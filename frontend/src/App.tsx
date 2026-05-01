import React from 'react';
import Globe from './components/Globe';
import Controls from './components/Controls';
import useSocket from './hooks/useSocket';

export default function App() {
  useSocket();

  return (
    <div className="app-root">
      <Globe />
      <Controls />
    </div>
  );
}
