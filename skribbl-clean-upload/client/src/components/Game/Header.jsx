import React, { useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { Clock, Copy, Check, LogOut, Sparkles, Pencil } from 'lucide-react';

export const Header = () => {
  const {
    roomCode,
    roundInfo,
    timeRemaining,
    gameState,
    isDrawer,
    currentWord,
    wordHint,
    drawerName,
    leaveRoom,
  } = useSocket();

  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    if (!roomCode) return;
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Timer style for paper theme
  const getTimerBadge = () => {
    if (timeRemaining > 30) {
      return 'text-blue-700 bg-blue-50 border-blue-200';
    }
    if (timeRemaining > 15) {
      return 'text-amber-700 bg-amber-50 border-amber-200';
    }
    return 'text-red-700 bg-red-50 border-red-300 animate-pulse font-black';
  };

  return (
    <header className="w-full paper-card px-5 py-3 shadow-md flex flex-wrap items-center justify-between gap-3 select-none border-2 border-slate-200">
      {/* Left: Round & Room Info */}
      <div className="flex items-center gap-3">
        {/* Round Badge */}
        <div className="bg-slate-100 border-2 border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700">
          Round <span className="text-blue-600 font-extrabold text-sm">{roundInfo.currentRound}</span> / {roundInfo.totalRounds}
        </div>

        {/* Room Code */}
        {roomCode && (
          <button
            onClick={handleCopyCode}
            className="flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 border-2 border-blue-200 px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold text-blue-700 transition-colors shadow-sm"
            title="Click to copy Room Code"
          >
            <span>ROOM: {roomCode}</span>
            {copied ? <Check size={14} className="text-blue-600 stroke-[3]" /> : <Copy size={14} className="text-blue-500" />}
          </button>
        )}
      </div>

      {/* Center: Secret Word or Blank Hints */}
      <div className="flex-1 flex justify-center text-center px-2">
        {gameState === 'SELECTING_WORD' && (
          <div className="text-sm font-bold text-slate-600 flex items-center gap-2">
            <Sparkles size={16} className="text-blue-500 animate-spin" />
            <span>{isDrawer ? 'Pick a word from the cards below!' : `${drawerName} is selecting a word...`}</span>
          </div>
        )}

        {gameState === 'DRAWING' && isDrawer && (
          <div className="flex flex-col items-center">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
              <Pencil size={12} className="text-blue-600" /> Your word to draw:
            </span>
            <span className="text-2xl font-black tracking-widest text-blue-600 font-heading">
              {currentWord.toUpperCase()}
            </span>
          </div>
        )}

        {gameState === 'DRAWING' && !isDrawer && (
          <div className="flex flex-col items-center">
            <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">{drawerName} is drawing</span>
            <div className="text-2xl sm:text-3xl font-mono font-black tracking-[0.3em] text-blue-600">
              {wordHint || '_ _ _ _'}
            </div>
          </div>
        )}

        {gameState === 'ROUND_END' && (
          <div className="flex flex-col items-center">
            <span className="text-[11px] uppercase font-bold text-slate-400">The secret word was:</span>
            <span className="text-2xl font-black tracking-wider text-blue-700 font-heading">
              {currentWord.toUpperCase()}
            </span>
          </div>
        )}
      </div>

      {/* Right: Timer & Exit */}
      <div className="flex items-center gap-3">
        {/* Timer */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 font-mono font-black text-sm tracking-wider shadow-inner ${getTimerBadge()}`}
        >
          <Clock size={16} />
          <span>{timeRemaining}s</span>
        </div>

        {/* Exit Button */}
        <button
          onClick={leaveRoom}
          className="p-2 bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-500 rounded-xl border-2 border-slate-200 hover:border-red-200 transition-colors"
          title="Leave Room"
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
};
