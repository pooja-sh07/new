const { Pool } = require('pg');

// Assume pool is configured in config/database.js
const pool = new Pool({
  // Connection string from environment variables
  connectionString: process.env.DATABASE_URL,
});

/**
 * Transaction-Safe Order Processing using FEFO (First-Expired, First-Out)
 */
exports.processCheckout = async (req, res) => {
  const { userId, prescriptionUuid, items, paymentMethod, taxAmount, copayAmount } = req.body;
  const client = await pool.connect();

  try {
    // 1. Begin Transaction
    await client.query('BEGIN');

    let totalAmount = 0;
    const processedItems = []; // To keep track of sales_items to insert

    // 2. Iterate through requested items and apply FEFO
    for (const item of items) {
      const { drug_id, quantity } = item;
      let remainingToFulfill = quantity;

      // Fetch available batches for this drug, ordered by earliest expiry (FEFO)
      // FOR UPDATE ensures row-level locking to prevent race conditions in concurrent transactions
      const batchResult = await client.query(
        `SELECT batch_id, quantity, selling_price, expiry_date 
         FROM inventory_batches 
         WHERE drug_id = $1 AND quantity > 0 
         ORDER BY expiry_date ASC 
         FOR UPDATE`,
        [drug_id]
      );

      const batches = batchResult.rows;
      let totalAvailable = batches.reduce((sum, b) => sum + b.quantity, 0);

      if (totalAvailable < remainingToFulfill) {
        throw new Error(`Insufficient stock for drug ID ${drug_id}. Requested: ${quantity}, Available: ${totalAvailable}`);
      }

      for (const batch of batches) {
        if (remainingToFulfill <= 0) break;

        const qtyFromBatch = Math.min(remainingToFulfill, batch.quantity);
        const subtotal = qtyFromBatch * batch.selling_price;
        
        totalAmount += subtotal;
        remainingToFulfill -= qtyFromBatch;

        // Decrement stock from the specific batch
        await client.query(
          `UPDATE inventory_batches 
           SET quantity = quantity - $1 
           WHERE batch_id = $2`,
          [qtyFromBatch, batch.batch_id]
        );

        // Record for receipt generation
        processedItems.push({
          drug_id,
          batch_id: batch.batch_id,
          quantity: qtyFromBatch,
          unit_price: batch.selling_price,
          subtotal
        });
      }
    }

    // Apply tax and deduct copay to calculate final total
    const finalTotal = totalAmount + taxAmount - copayAmount;

    // 3. Create Sales Receipt
    const receiptResult = await client.query(
      `INSERT INTO sales_receipts (user_id, prescription_uuid, total_amount, tax_amount, copay_amount, payment_method)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING receipt_id`,
      [userId, prescriptionUuid || null, finalTotal, taxAmount, copayAmount, paymentMethod]
    );
    const receiptId = receiptResult.rows[0].receipt_id;

    // 4. Create Sales Items
    for (const pi of processedItems) {
      await client.query(
        `INSERT INTO sales_items (receipt_id, drug_id, batch_id, quantity, unit_price, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [receiptId, pi.drug_id, pi.batch_id, pi.quantity, pi.unit_price, pi.subtotal]
      );
    }

    // 5. Update Prescription Status if applicable
    if (prescriptionUuid) {
      await client.query(
        `UPDATE prescriptions SET status = 'FILLED' WHERE prescription_uuid = $1`,
        [prescriptionUuid]
      );
    }

    // 6. Commit Transaction
    await client.query('COMMIT');
    
    res.status(200).json({ 
      success: true, 
      message: 'Checkout processed successfully.',
      receiptId: receiptId
    });

  } catch (error) {
    // 7. Rollback Transaction on any error
    await client.query('ROLLBACK');
    console.error('Checkout Transaction Error:', error);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    // Release the client back to the pool
    client.release();
  }
};
