import React from 'react';
import { Header } from './Header';
import { Scoreboard } from './Scoreboard';
import { Canvas } from './Canvas';
import { ChatBox } from './ChatBox';
import { WordSelector } from './WordSelector';
import { GameOverModal } from '../Results/GameOverModal';

export const GameView = () => {
  return (
    <div className="flex flex-col h-screen max-h-screen p-2 sm:p-4 gap-3 max-w-[1600px] mx-auto w-full select-none overflow-hidden">
      {/* Header bar */}
      <Header />

      {/* Main Game Arena */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0">
        {/* Left Column: Player Scoreboard */}
        <div className="hidden lg:block lg:col-span-3 h-full min-h-0">
          <Scoreboard />
        </div>

        {/* Center Column: Canvas */}
        <div className="lg:col-span-6 flex flex-col items-center justify-start h-full min-h-0 overflow-y-auto">
          <Canvas />
        </div>

        {/* Right Column: Guesses & Chat */}
        <div className="lg:col-span-3 h-full min-h-0">
          <ChatBox />
        </div>
      </div>

      {/* Modals */}
      <WordSelector />
      <GameOverModal />
    </div>
  );
};
