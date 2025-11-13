import React from 'react';

const Header = () => {
  return (
    <header className="bg-black text-white p-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Stream Pulse</h1>
        <button
          className="bg-white text-black px-3 py-2 rounded hover:bg-gray-200"
          onClick={() => window.open('http://localhost:3001/dashboards', '_blank')}
        >
          Open Monitoring Dashboard
        </button>
      </div>
    </header>
  );
}

export default Header;
