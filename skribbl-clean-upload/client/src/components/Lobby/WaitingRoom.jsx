import React, { useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { ChatBox } from '../Game/ChatBox';
import { Copy, Check, Play, Users, Crown, LogOut, ShieldAlert } from 'lucide-react';

export const WaitingRoom = () => {
  const {
    roomCode,
    isHost,
    players,
    roundInfo,
    startGame,
    leaveRoom,
    socketId,
  } = useSocket();

  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    if (!roomCode) return;
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const canStart = players.length >= 2;

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] p-4 select-none max-w-5xl mx-auto w-full">
      {/* Top Paper Banner */}
      <div className="w-full paper-card p-6 shadow-xl mb-6 flex flex-wrap items-center justify-between gap-4 border-2 border-slate-200">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-slate-400">Share Code With Friends</span>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-3xl sm:text-4xl font-black font-mono tracking-widest text-blue-600">
              {roomCode}
            </span>
            <button
              onClick={handleCopyCode}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 border-2 border-blue-200 rounded-xl text-xs font-bold text-blue-700 transition-colors shadow-sm"
            >
              {copied ? (
                <>
                  <Check size={14} className="text-blue-600 stroke-[3]" />
                  <span className="text-blue-600">Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={14} className="text-blue-500" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Room Info & Exit */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs font-bold text-slate-400 uppercase">Match Length</div>
            <div className="text-lg font-black text-blue-600">{roundInfo.totalRounds} Rounds</div>
          </div>
          <button
            onClick={leaveRoom}
            className="p-3 bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-600 rounded-2xl border-2 border-slate-200 hover:border-red-200 transition-colors"
            title="Leave Room"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>

      {/* Main Grid: Player Roster & Waiting Chat */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full flex-1">
        {/* Players List Card */}
        <div className="paper-card p-6 shadow-xl flex flex-col justify-between border-2 border-slate-200">
          <div>
            <div className="flex items-center justify-between mb-4 border-b-2 border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 font-heading">
                <Users size={20} className="text-blue-600" />
                <span>Players in Lobby ({players.length})</span>
              </h3>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">
                Min. 2 Players
              </span>
            </div>

            {/* Players Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
              {players.map((player) => {
                const isMe = player.id === socketId;
                return (
                  <div
                    key={player.id}
                    className={`flex items-center gap-2.5 p-3 rounded-2xl border-2 transition-all ${
                      isMe
                        ? 'bg-blue-50/70 border-blue-400 shadow-sm'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                      {player.nickname.charAt(0).toUpperCase()}
                    </div>
                    <div className="truncate flex-1">
                      <div className="text-sm font-bold text-slate-800 truncate">
                        {player.nickname} {isMe && <span className="text-xs font-semibold text-blue-600">(You)</span>}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400">
                        {player.isHost ? 'Host' : 'Ready'}
                      </div>
                    </div>
                    {player.isHost && (
                      <Crown size={16} className="text-amber-500 shrink-0" title="Host" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Start Action */}
          <div className="mt-6 pt-4 border-t-2 border-slate-100">
            {isHost ? (
              <div>
                {!canStart && (
                  <div className="flex items-center justify-center gap-2 text-xs text-amber-700 mb-3 font-semibold bg-amber-50 py-2 px-3 rounded-xl border-2 border-amber-200">
                    <ShieldAlert size={14} className="text-amber-600" />
                    <span>Invite at least 1 more player to begin!</span>
                  </div>
                )}
                <button
                  onClick={startGame}
                  disabled={!canStart}
                  className="w-full py-4 btn-paper-blue rounded-2xl font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Play size={20} className="fill-current" />
                  <span>Start Game</span>
                </button>
              </div>
            ) : (
              <div className="py-4 bg-slate-50 rounded-2xl text-center text-sm font-bold text-slate-500 border-2 border-slate-200 flex items-center justify-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping"></span>
                <span>Waiting for the host to start the game...</span>
              </div>
            )}
          </div>
        </div>

        {/* Lobby Chat (Paper Lined) */}
        <div className="h-[460px]">
          <ChatBox />
        </div>
      </div>
    </div>
  );
};
