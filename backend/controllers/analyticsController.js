const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

/**
 * Expiry Risk Matrix
 * Calculates a time-delta matrix for drugs expiring in < 30, < 60, and < 90 days.
 */
exports.getExpiryRisk = async (req, res) => {
  try {
    const query = `
      SELECT 
        SUM(CASE WHEN expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN quantity ELSE 0 END) AS risk_30_days,
        SUM(CASE WHEN expiry_date > CURRENT_DATE + INTERVAL '30 days' AND expiry_date <= CURRENT_DATE + INTERVAL '60 days' THEN quantity ELSE 0 END) AS risk_60_days,
        SUM(CASE WHEN expiry_date > CURRENT_DATE + INTERVAL '60 days' AND expiry_date <= CURRENT_DATE + INTERVAL '90 days' THEN quantity ELSE 0 END) AS risk_90_days
      FROM inventory_batches
      WHERE quantity > 0;
    `;
    const result = await pool.query(query);
    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Error fetching expiry risk:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

/**
 * Low Stock Alerts
 * Flags items where total aggregated stock quantity <= reorder_level
 */
exports.getLowStockAlerts = async (req, res) => {
  try {
    const query = `
      SELECT d.drug_id, d.name, d.sku, d.reorder_level, COALESCE(SUM(ib.quantity), 0) AS total_quantity
      FROM drugs d
      LEFT JOIN inventory_batches ib ON d.drug_id = ib.drug_id
      GROUP BY d.drug_id
      HAVING COALESCE(SUM(ib.quantity), 0) <= d.reorder_level
      ORDER BY total_quantity ASC;
    `;
    const result = await pool.query(query);
    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Error fetching low stock alerts:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

/**
 * Consumption Trends Analytics
 * Pulls monthly consumption volume and revenue grouped by month for the past 12 months using DATE_TRUNC
 */
exports.getConsumptionTrends = async (req, res) => {
  try {
    const query = `
      SELECT 
        DATE_TRUNC('month', sr.transaction_date) AS month_period,
        SUM(si.quantity) AS total_volume_sold,
        SUM(si.subtotal) AS total_revenue
      FROM sales_receipts sr
      JOIN sales_items si ON sr.receipt_id = si.receipt_id
      WHERE sr.transaction_date >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY month_period
      ORDER BY month_period ASC;
    `;
    const result = await pool.query(query);
    
    // Format output for Recharts frontend
    const formattedData = result.rows.map(row => ({
      month: new Date(row.month_period).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      volume: parseInt(row.total_volume_sold, 10),
      revenue: parseFloat(row.total_revenue)
    }));

    res.status(200).json({ success: true, data: formattedData });
  } catch (error) {
    console.error('Error fetching consumption trends:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};
