import React, { useState, useRef, useEffect } from 'react';
import { useSocket } from '../../context/SocketContext';
import { Send, MessageSquare, CheckCircle2, HelpCircle } from 'lucide-react';

export const ChatBox = () => {
  const { messages, submitGuess, isDrawer, gameState, players, socketId } = useSocket();
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);

  const me = players.find(p => p.id === socketId);
  const hasGuessed = me?.hasGuessed || false;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    submitGuess(inputText);
    setInputText('');
  };

  const isInputDisabled = isDrawer && gameState === 'DRAWING';

  return (
    <div className="flex flex-col h-full paper-card shadow-xl overflow-hidden border-2 border-slate-200">
      {/* Chat Paper Header */}
      <div className="px-4 py-3 bg-slate-50 border-b-2 border-slate-100 flex items-center justify-between">
        <h3 className="text-xs font-bold tracking-wider uppercase text-slate-600 font-heading flex items-center gap-1.5">
          <MessageSquare size={15} className="text-blue-600" />
          <span>Guesses & Notes</span>
        </h3>
        {hasGuessed && gameState === 'DRAWING' && (
          <span className="text-[11px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full border border-blue-200 flex items-center gap-1">
            <CheckCircle2 size={12} className="text-blue-600" /> Word Solved
          </span>
        )}
      </div>

      {/* Notepad Messages Stream */}
      <div className="flex-1 p-3 overflow-y-auto space-y-2 text-sm paper-lined">
        {messages.map((msg) => {
          if (msg.type === 'system') {
            return (
              <div
                key={msg.id}
                className="bg-blue-50 text-blue-800 text-xs py-1.5 px-3 rounded-xl border border-blue-200 text-center font-bold shadow-xs"
              >
                {msg.text}
              </div>
            );
          }

          if (msg.type === 'success') {
            return (
              <div
                key={msg.id}
                className="bg-emerald-50 text-emerald-800 text-xs py-1.5 px-3 rounded-xl border border-emerald-200 font-bold shadow-xs flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0 stroke-[2.5]" />
                <span>{msg.text}</span>
              </div>
            );
          }

          if (msg.type === 'close') {
            return (
              <div
                key={msg.id}
                className="bg-amber-50 text-amber-900 text-xs py-1 px-3 rounded-xl border border-amber-200 font-semibold shadow-xs flex items-center gap-1.5"
              >
                <HelpCircle size={13} className="text-amber-600 shrink-0" />
                <span>{msg.text}</span>
              </div>
            );
          }

          if (msg.type === 'self-guessed-chat') {
            return (
              <div key={msg.id} className="text-xs text-slate-500 italic bg-slate-50/80 px-2 py-1 rounded-lg">
                <span className="font-bold text-blue-600">{msg.senderName}: </span>
                {msg.text}
              </div>
            );
          }

          return (
            <div key={msg.id} className="break-words px-1">
              <span className="font-bold text-blue-700">{msg.senderName}: </span>
              <span className="text-slate-800 font-medium">{msg.text}</span>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Guess Input Box */}
      <form onSubmit={handleSubmit} className="p-2.5 bg-slate-50 border-t-2 border-slate-100 flex gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={
            isDrawer && gameState === 'DRAWING'
              ? 'You are drawing! No guessing.'
              : hasGuessed && gameState === 'DRAWING'
              ? 'Chat with other guessers...'
              : 'Type your guess here...'
          }
          disabled={isInputDisabled}
          maxLength={60}
          className="flex-1 bg-white border-2 border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50 disabled:bg-slate-100 shadow-inner font-medium"
        />
        <button
          type="submit"
          disabled={isInputDisabled || !inputText.trim()}
          className="btn-paper-blue p-2.5 rounded-xl transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
          title="Send Guess"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};
