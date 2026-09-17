import React from 'react';
import { useSocket } from '../../context/SocketContext';
import { Crown, Paintbrush, CheckCircle2, Trophy, Users } from 'lucide-react';

export const Scoreboard = () => {
  const { players, socketId } = useSocket();

  // Sort players by score descending
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="flex flex-col h-full paper-card shadow-xl overflow-hidden border-2 border-slate-200">
      <div className="px-4 py-3 bg-slate-50 border-b-2 border-slate-100 flex items-center justify-between">
        <h3 className="text-xs font-bold tracking-wider uppercase text-slate-600 font-heading flex items-center gap-1.5">
          <Users size={15} className="text-blue-600" />
          <span>Scoreboard ({players.length})</span>
        </h3>
      </div>

      <div className="flex-1 p-2.5 overflow-y-auto space-y-2 paper-lined">
        {sortedPlayers.map((player, index) => {
          const isMe = player.id === socketId;

          return (
            <div
              key={player.id}
              className={`flex items-center justify-between p-2.5 rounded-2xl border-2 transition-all ${
                player.hasGuessed
                  ? 'bg-blue-50/80 border-blue-400 shadow-xs'
                  : isMe
                  ? 'bg-white border-blue-500 shadow-sm ring-1 ring-blue-300'
                  : 'bg-white border-slate-200 shadow-xs'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {/* Rank Badge */}
                <span className={`text-xs font-black w-5 text-center ${
                  index === 0 ? 'text-amber-500' : index === 1 ? 'text-slate-400' : index === 2 ? 'text-amber-700' : 'text-slate-400'
                }`}>
                  #{index + 1}
                </span>

                {/* Status Icons (Clean SVG icons, no emojis) */}
                <div className="flex items-center gap-1">
                  {player.isHost && (
                    <Crown size={14} className="text-amber-500 shrink-0" title="Room Host" />
                  )}
                  {player.isDrawing && (
                    <Paintbrush size={14} className="text-blue-600 shrink-0 animate-bounce" title="Currently Drawing" />
                  )}
                  {player.hasGuessed && (
                    <CheckCircle2 size={14} className="text-blue-600 stroke-[2.5] shrink-0" title="Guessed Correctly" />
                  )}
                </div>

                {/* Nickname */}
                <div className="truncate text-sm font-bold text-slate-800">
                  {player.nickname} {isMe && <span className="text-xs font-bold text-blue-600">(You)</span>}
                </div>
              </div>

              {/* Score */}
              <div className="text-right shrink-0">
                <span className="text-sm font-black text-blue-600">{player.score}</span>
                <span className="text-[10px] text-slate-400 font-bold ml-1">pts</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
