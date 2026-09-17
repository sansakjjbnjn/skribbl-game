import React, { useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { Pencil, PlusCircle, LogIn, Loader2, Sparkles, X, Users, Compass } from 'lucide-react';

export const LobbyView = () => {
  const {
    nickname,
    setNickname,
    createRoom,
    joinRoom,
    quickPlay,
    cancelQuickPlay,
    quickPlayStatus,
    roomError,
  } = useSocket();

  const [activeTab, setActiveTab] = useState('create'); // 'create' | 'join'
  const [joinCode, setJoinCode] = useState('');
  const [selectedRounds, setSelectedRounds] = useState(3);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!nickname.trim()) return;
    createRoom(nickname, selectedRounds);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!nickname.trim() || !joinCode.trim()) return;
    joinRoom(joinCode, nickname);
  };

  const handleQuickPlay = () => {
    if (!nickname.trim()) return;
    quickPlay(nickname);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] p-4 select-none">
      {/* Paper Header Banner */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center p-3.5 bg-blue-600 text-white rounded-3xl shadow-lg shadow-blue-500/25 mb-3 border-2 border-blue-700">
          <Pencil size={32} className="stroke-[2.5]" />
        </div>
        <h1 className="text-5xl sm:text-6xl font-black text-blue-600 font-heading tracking-tight drop-shadow-sm">
          SKRIBBL
        </h1>
        <p className="text-slate-500 text-sm sm:text-base mt-1 font-semibold flex items-center justify-center gap-1.5">
          <span>Paper Sketch Edition</span>
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
          <span>Real-Time Drawing Game</span>
        </p>
      </div>

      {/* Main White Paper Card */}
      <div className="paper-card p-6 sm:p-8 max-w-md w-full shadow-2xl relative overflow-hidden border-2 border-slate-200">
        {/* Decorative Top Paper Stripe */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-500 via-sky-400 to-blue-600"></div>

        {/* Error Alert */}
        {roomError && (
          <div className="mb-5 bg-red-50 border-2 border-red-200 text-red-600 text-xs py-2.5 px-3.5 rounded-2xl text-center font-bold animate-shake shadow-sm">
            {roomError}
          </div>
        )}

        {/* Nickname Input */}
        <div className="mb-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
            Your Nickname
          </label>
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Type your name..."
            maxLength={16}
            className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-base text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all font-semibold shadow-inner"
          />
        </div>

        {/* Quick Play Action */}
        <div className="mb-6">
          {quickPlayStatus.inQueue ? (
            <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-4 text-center relative">
              <div className="flex items-center justify-center gap-2 text-blue-700 text-sm font-bold mb-1">
                <Loader2 size={18} className="animate-spin text-blue-600" />
                <span>{quickPlayStatus.message || 'Finding players...'}</span>
              </div>
              <p className="text-xs text-slate-500 font-medium">Auto-starts when lobby is ready.</p>
              <button
                onClick={cancelQuickPlay}
                className="mt-3 inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1 rounded-full font-bold transition-colors"
              >
                <X size={13} /> Cancel Queue
              </button>
            </div>
          ) : (
            <button
              onClick={handleQuickPlay}
              disabled={!nickname.trim()}
              className="w-full py-3.5 px-4 btn-paper-blue rounded-2xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-md hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Compass size={18} />
              <span>Quick Play (Auto-Match)</span>
            </button>
          )}
        </div>

        {/* Paper Divider */}
        <div className="relative flex py-2 items-center mb-6">
          <div className="flex-grow border-t-2 border-slate-100"></div>
          <span className="flex-shrink mx-4 text-[11px] uppercase tracking-widest text-slate-400 font-bold">
            Or Private Room
          </span>
          <div className="flex-grow border-t-2 border-slate-100"></div>
        </div>

        {/* Tabs: Create vs Join */}
        <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-5 border border-slate-200">
          <button
            onClick={() => setActiveTab('create')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'create'
                ? 'bg-white text-blue-600 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Create Room
          </button>
          <button
            onClick={() => setActiveTab('join')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'join'
                ? 'bg-white text-blue-600 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Join with Code
          </button>
        </div>

        {/* Tab 1: Create Room */}
        {activeTab === 'create' && (
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Number of Rounds
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[2, 3, 5, 8].map((rounds) => (
                  <button
                    key={rounds}
                    type="button"
                    onClick={() => setSelectedRounds(rounds)}
                    className={`py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                      selectedRounds === rounds
                        ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {rounds} Rounds
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!nickname.trim()}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 btn-paper-blue text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <PlusCircle size={18} />
              <span>Create Private Room</span>
            </button>
          </form>
        )}

        {/* Tab 2: Join Room */}
        {activeTab === 'join' && (
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Room Code
              </label>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. XK9B"
                maxLength={4}
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-center text-xl uppercase font-mono font-black tracking-widest text-blue-600 placeholder-slate-300 focus:outline-none focus:border-blue-500 focus:bg-white transition-all shadow-inner"
              />
            </div>

            <button
              type="submit"
              disabled={!nickname.trim() || !joinCode.trim()}
              className="w-full py-3.5 btn-paper-blue rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LogIn size={18} />
              <span>Join Room</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
