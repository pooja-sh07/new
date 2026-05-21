import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, AreaChart, Area, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';

const Dashboard = () => {
  const [consumptionData, setConsumptionData] = useState([]);
  const [stockData, setStockData] = useState([]);
  const [expiryData, setExpiryData] = useState([]);

  useEffect(() => {
    // In production, fetch these from your Express API endpoints
    // Mocking the responses for demonstration
    setConsumptionData([
      { month: 'Jan 2023', volume: 4000, revenue: 24000 },
      { month: 'Feb 2023', volume: 3000, revenue: 13980 },
      { month: 'Mar 2023', volume: 2000, revenue: 9800 },
      { month: 'Apr 2023', volume: 2780, revenue: 39080 },
      { month: 'May 2023', volume: 1890, revenue: 4800 },
      { month: 'Jun 2023', volume: 2390, revenue: 3800 },
    ]);

    setStockData([
      { name: 'Amoxicillin', currentStock: 400, reorderThreshold: 100 },
      { name: 'Ibuprofen', currentStock: 150, reorderThreshold: 200 }, // Low stock
      { name: 'Lisinopril', currentStock: 300, reorderThreshold: 50 },
      { name: 'Metformin', currentStock: 80, reorderThreshold: 150 },  // Low stock
    ]);

    setExpiryData([
      { name: 'Risk Window', '30 Days': 120, '60 Days': 350, '90 Days': 500 }
    ]);
  }, []);

  return (
    <div style={{ padding: '20px', backgroundColor: '#f5f7fa', minHeight: '100vh' }}>
      <h1 style={{ color: '#2c3e50', marginBottom: '20px' }}>Analytics Dashboard</h1>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' }}>
        
        {/* Consumption Trends */}
        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          <h3 style={{ marginBottom: '15px', color: '#34495e' }}>Monthly Revenue Trends</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={consumptionData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" />
                <YAxis />
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#8884d8" fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock Distribution vs Thresholds */}
        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          <h3 style={{ marginBottom: '15px', color: '#34495e' }}>Stock Levels vs Reorder Threshold</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip cursor={{fill: 'transparent'}}/>
                <Legend />
                <Bar dataKey="currentStock" fill="#82ca9d" name="Current Stock" />
                <Bar dataKey="reorderThreshold" fill="#ff7675" name="Reorder Threshold" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expiry Risk Matrix */}
        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          <h3 style={{ marginBottom: '15px', color: '#34495e' }}>Expiry Risk Matrix (Volume)</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={expiryData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" />
                <Tooltip />
                <Legend />
                <Bar dataKey="30 Days" stackId="a" fill="#d63031" />
                <Bar dataKey="60 Days" stackId="a" fill="#e17055" />
                <Bar dataKey="90 Days" stackId="a" fill="#fdcb6e" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
