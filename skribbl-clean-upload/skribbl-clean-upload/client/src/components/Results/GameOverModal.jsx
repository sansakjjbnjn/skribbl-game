import React, { useEffect } from 'react';
import { useSocket } from '../../context/SocketContext';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, LogOut, Award, Medal } from 'lucide-react';

export const GameOverModal = () => {
  const { gameState, gameEndData, isHost, playAgain, leaveRoom } = useSocket();

  useEffect(() => {
    if (gameState === 'GAME_END') {
      const count = 200;
      const defaults = { origin: { y: 0.7 } };

      function fire(particleRatio, opts) {
        confetti({
          ...defaults,
          ...opts,
          particleCount: Math.floor(count * particleRatio),
        });
      }

      fire(0.25, { spread: 26, startVelocity: 55 });
      fire(0.2, { spread: 60 });
      fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
      fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
      fire(0.1, { spread: 120, startVelocity: 45 });
    }
  }, [gameState]);

  if (gameState !== 'GAME_END' || !gameEndData) {
    return null;
  }

  const podium = gameEndData.podium || [];
  const first = podium[0];
  const second = podium[1];
  const third = podium[2];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4 animate-fade-in select-none">
      <div className="paper-card p-6 sm:p-8 max-w-lg w-full shadow-2xl text-center flex flex-col items-center border-2 border-slate-200 bg-white">
        {/* Trophy Icon */}
        <div className="w-16 h-16 rounded-3xl bg-blue-50 border-2 border-blue-200 flex items-center justify-center text-blue-600 mb-3 shadow-md">
          <Trophy size={36} className="stroke-[2.2]" />
        </div>

        <h2 className="text-3xl sm:text-4xl font-black text-slate-800 font-heading tracking-tight">
          Match Finished!
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-6 font-medium">
          Final scores and podium standings:
        </p>

        {/* Paper Podium Top 3 */}
        <div className="grid grid-cols-3 gap-2.5 w-full items-end mb-6">
          {/* 2nd Place */}
          <div className="flex flex-col items-center">
            {second ? (
              <>
                <div className="text-xs font-bold text-slate-700 truncate w-full mb-1">
                  {second.nickname}
                </div>
                <div className="w-full bg-slate-100 border-2 border-slate-200 rounded-t-2xl py-3 flex flex-col items-center justify-center h-24 shadow-sm">
                  <span className="text-lg font-black text-slate-500">2nd</span>
                  <span className="text-xs font-bold text-blue-600">{second.score} pts</span>
                </div>
              </>
            ) : (
              <div className="h-24 w-full" />
            )}
          </div>

          {/* 1st Place */}
          <div className="flex flex-col items-center">
            {first && (
              <>
                <Award size={24} className="text-blue-600 mb-1 animate-bounce" />
                <div className="text-xs font-black text-blue-700 truncate w-full mb-1">
                  {first.nickname}
                </div>
                <div className="w-full bg-blue-50 border-2 border-blue-400 rounded-t-2xl py-4 flex flex-col items-center justify-center h-32 shadow-md">
                  <span className="text-2xl font-black text-blue-700">1st</span>
                  <span className="text-sm font-black text-blue-800">{first.score} pts</span>
                </div>
              </>
            )}
          </div>

          {/* 3rd Place */}
          <div className="flex flex-col items-center">
            {third ? (
              <>
                <div className="text-xs font-bold text-slate-700 truncate w-full mb-1">
                  {third.nickname}
                </div>
                <div className="w-full bg-slate-100 border-2 border-slate-200 rounded-t-2xl py-3 flex flex-col items-center justify-center h-20 shadow-sm">
                  <span className="text-base font-black text-slate-500">3rd</span>
                  <span className="text-xs font-bold text-blue-600">{third.score} pts</span>
                </div>
              </>
            ) : (
              <div className="h-20 w-full" />
            )}
          </div>
        </div>

        {/* Full Leaderboard List */}
        <div className="w-full max-h-36 overflow-y-auto space-y-1 mb-6 bg-slate-50 rounded-2xl p-2.5 border-2 border-slate-200 paper-lined">
          {podium.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between text-xs px-3 py-1.5 rounded-xl bg-white text-slate-700 border border-slate-200 shadow-2xs font-semibold"
            >
              <span>
                <strong className="text-slate-400 mr-2">#{p.rank}</strong>
                {p.nickname}
              </span>
              <span className="font-bold text-blue-600">{p.score} pts</span>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 w-full">
          {isHost ? (
            <button
              onClick={playAgain}
              className="flex-1 py-3 px-4 btn-paper-blue rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:scale-[1.01] active:scale-[0.99] transition-all"
            >
              <RotateCcw size={16} />
              <span>Play Again</span>
            </button>
          ) : (
            <div className="flex-1 py-3 px-4 bg-slate-100 text-slate-500 rounded-2xl text-xs font-bold text-center border-2 border-slate-200">
              Waiting for host to restart...
            </div>
          )}

          <button
            onClick={leaveRoom}
            className="py-3 px-4 bg-white hover:bg-red-50 text-slate-600 hover:text-red-600 rounded-2xl font-bold text-sm flex items-center justify-center gap-1.5 border-2 border-slate-200 hover:border-red-200 transition-colors shadow-xs"
          >
            <LogOut size={16} />
            <span>Leave</span>
          </button>
        </div>
      </div>
    </div>
  );
};
