import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useBarcodeScanner } from '../hooks/useBarcodeScanner';

const Checkout = () => {
  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    defaultValues: {
      prescriptionUuid: '',
      paymentMethod: 'CASH',
      items: []
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items'
  });

  const [taxRate] = useState(0.07); // 7% tax
  const [copayAmount, setCopayAmount] = useState(0);

  // Watch items array to calculate totals dynamically
  const watchItems = watch('items');

  // Simulated API call for barcode lookup
  const lookupDrugBySku = async (sku) => {
    // In production, this would be a fetch call to your API
    console.log(`Looking up SKU: ${sku}`);
    return {
      drug_id: 'mock-uuid-1234',
      name: 'Amoxicillin 500mg',
      sku: sku,
      unit_price: 15.50
    };
  };

  // Barcode Scanner Integration
  useBarcodeScanner(async (barcodeData) => {
    console.log('Scanned barcode:', barcodeData);
    const drug = await lookupDrugBySku(barcodeData);
    if (drug) {
      append({
        drug_id: drug.drug_id,
        name: drug.name,
        sku: drug.sku,
        quantity: 1,
        unit_price: drug.unit_price
      });
    }
  });

  // Calculate Totals
  const subtotal = watchItems.reduce((sum, item) => sum + (parseInt(item.quantity || 0) * item.unit_price), 0);
  const taxAmount = subtotal * taxRate;
  const finalTotal = subtotal + taxAmount - copayAmount;

  const onSubmit = async (data) => {
    const payload = {
      ...data,
      taxAmount,
      copayAmount,
      userId: 'mock-user-id-5678' // Should come from Auth context
    };
    
    console.log('Submitting Order:', payload);
    // Submit to /api/checkout endpoint here
  };

  return (
    <div className="checkout-container" style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h2>Pharmacy Checkout</h2>
      
      <form onSubmit={handleSubmit(onSubmit)}>
        <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
          <div>
            <label>Prescription UUID (Optional)</label>
            <input {...register('prescriptionUuid')} placeholder="e.g., xxx-yyy-zzz" style={{ display: 'block', padding: '8px' }} />
          </div>
          <div>
            <label>Payment Method</label>
            <select {...register('paymentMethod')} style={{ display: 'block', padding: '8px' }}>
              <option value="CASH">Cash</option>
              <option value="CARD">Credit/Debit Card</option>
              <option value="INSURANCE">Insurance</option>
            </select>
          </div>
        </div>

        <div className="items-section">
          <h3>Scanned Items</h3>
          <p style={{ fontSize: '0.8em', color: 'gray' }}>Waiting for barcode scanner input...</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #ccc', textAlign: 'left' }}>
                <th>Drug Name</th>
                <th>SKU</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => (
                <tr key={field.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td>{field.name}</td>
                  <td>{field.sku}</td>
                  <td>
                    <input
                      type="number"
                      {...register(`items.${index}.quantity`, { required: true, min: 1 })}
                      style={{ width: '60px', padding: '5px' }}
                    />
                  </td>
                  <td>${field.unit_price.toFixed(2)}</td>
                  <td>${(watchItems[index]?.quantity * field.unit_price || 0).toFixed(2)}</td>
                  <td>
                    <button type="button" onClick={() => remove(index)} style={{ color: 'red' }}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {fields.length === 0 && <div style={{ textAlign: 'center', padding: '20px' }}>No items added.</div>}
        </div>

        <div className="summary-section" style={{ borderTop: '2px solid #ccc', paddingTop: '20px', textAlign: 'right' }}>
          <div style={{ marginBottom: '10px' }}>
            <label style={{ marginRight: '10px' }}>Co-pay Deductible ($):</label>
            <input 
              type="number" 
              value={copayAmount} 
              onChange={(e) => setCopayAmount(parseFloat(e.target.value) || 0)}
              style={{ width: '80px', padding: '5px' }} 
            />
          </div>
          <p><strong>Subtotal:</strong> ${subtotal.toFixed(2)}</p>
          <p><strong>Tax (7%):</strong> ${taxAmount.toFixed(2)}</p>
          <h3 style={{ color: '#2c3e50' }}>Total: ${Math.max(0, finalTotal).toFixed(2)}</h3>
          
          <button type="submit" disabled={fields.length === 0} style={{ padding: '10px 20px', fontSize: '1.2em', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
            Complete Transaction
          </button>
        </div>
      </form>
    </div>
  );
};

export default Checkout;
