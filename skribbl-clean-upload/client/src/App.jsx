import React from 'react';
import { useSocket } from './context/SocketContext';
import { LobbyView } from './components/Lobby/LobbyView';
import { WaitingRoom } from './components/Lobby/WaitingRoom';
import { GameView } from './components/Game/GameView';
import { Wifi, WifiOff } from 'lucide-react';

function GameRouter() {
  const { isConnected, roomCode, gameState } = useSocket();

  return (
    <div className="min-h-screen text-slate-800 relative font-['Inter',sans-serif]">
      {/* Network Status Indicator */}
      <div className="fixed bottom-3 right-3 z-50 flex items-center gap-2 bg-white/95 border-2 border-slate-200 px-3 py-1.5 rounded-full text-xs shadow-md">
        {isConnected ? (
          <>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-slate-600 font-semibold flex items-center gap-1">
              <Wifi size={13} className="text-blue-600" /> Connected
            </span>
          </>
        ) : (
          <>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping"></span>
            <span className="text-amber-700 font-semibold flex items-center gap-1">
              <WifiOff size={13} /> Connecting...
            </span>
          </>
        )}
      </div>

      {/* View routing */}
      {!roomCode ? (
        <LobbyView />
      ) : gameState === 'LOBBY' ? (
        <WaitingRoom />
      ) : (
        <GameView />
      )}
    </div>
  );
}

export default function App() {
  return <GameRouter />;
}
