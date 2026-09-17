import React from 'react';
import { useSocket } from '../../context/SocketContext';
import { Pencil, Clock } from 'lucide-react';

export const WordSelector = () => {
  const { isDrawer, gameState, wordChoices, selectWord, timeRemaining } = useSocket();

  if (!isDrawer || gameState !== 'SELECTING_WORD' || wordChoices.length === 0) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in select-none">
      <div className="paper-card p-6 sm:p-8 max-w-lg w-full shadow-2xl text-center flex flex-col items-center border-2 border-blue-200 bg-white">
        {/* Pencil Icon */}
        <div className="w-12 h-12 rounded-2xl bg-blue-50 border-2 border-blue-200 flex items-center justify-center text-blue-600 mb-3 shadow-sm">
          <Pencil size={24} className="stroke-[2.5]" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-800 font-heading tracking-tight">
          Choose Your Word
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-6 font-medium">
          You are the drawer this round! Pick a word to sketch:
        </p>

        {/* 3 Paper Flashcards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full mb-6">
          {wordChoices.map((word, idx) => (
            <button
              key={word}
              onClick={() => selectWord(word)}
              className="py-4 px-3 rounded-2xl font-black text-base sm:text-lg uppercase tracking-wider bg-white hover:bg-blue-50 border-2 border-slate-200 hover:border-blue-500 text-blue-600 shadow-sm hover:shadow-md hover:scale-105 transition-all active:scale-95"
            >
              <div className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">
                Choice #{idx + 1}
              </div>
              <span className="font-heading">{word}</span>
            </button>
          ))}
        </div>

        {/* Countdown */}
        <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-amber-700 bg-amber-50 border-2 border-amber-200 px-3.5 py-1.5 rounded-full">
          <Clock size={14} className="text-amber-600" />
          <span>Auto-selecting in {timeRemaining}s</span>
        </div>
      </div>
    </div>
  );
};
