import React from 'react';
import Checkout from './components/Checkout';
import Dashboard from './components/Dashboard';

function App() {
  return (
    <div>
      <Dashboard />
      <hr style={{ margin: '40px 0' }} />
      <Checkout />
    </div>
  );
}

export default App;
