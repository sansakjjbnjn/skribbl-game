import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

export const SocketContext = createContext(null);

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || `http://${window.location.hostname}:4000`;

export const SocketProvider = ({ children }) => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [socketId, setSocketId] = useState(null);

  // Player & Room State - Per-tab isolation via sessionStorage
  const [nickname, setNickname] = useState(() => {
    const saved = sessionStorage.getItem('skribbl_nickname');
    if (saved) return saved;
    const randomDefault = `Player_${Math.floor(100 + Math.random() * 900)}`;
    sessionStorage.setItem('skribbl_nickname', randomDefault);
    return randomDefault;
  });
  const [roomCode, setRoomCode] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const [room, setRoom] = useState(null);
  const [players, setPlayers] = useState([]);
  const [gameState, setGameState] = useState('LOBBY'); // LOBBY, SELECTING_WORD, DRAWING, ROUND_END, GAME_END
  const [roomError, setRoomError] = useState(null);

  // Quick Play State
  const [quickPlayStatus, setQuickPlayStatus] = useState({ inQueue: false, queueLength: 0, message: '' });

  // In-Game Round State
  const [drawerId, setDrawerId] = useState(null);
  const [drawerName, setDrawerName] = useState('');
  const [wordChoices, setWordChoices] = useState([]);
  const [currentWord, setCurrentWord] = useState(''); // Only set if current player is drawer or at round end
  const [wordHint, setWordHint] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [roundInfo, setRoundInfo] = useState({ currentRound: 1, totalRounds: 3 });
  const [roundEndData, setRoundEndData] = useState(null);
  const [gameEndData, setGameEndData] = useState(null);

  // Chat & Stroke state
  const [messages, setMessages] = useState([]);
  const [canvasHistory, setCanvasHistory] = useState([]);

  useEffect(() => {
    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      upgrade: false,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
      setIsConnected(true);
      setSocketId(socket.id);
      setRoomError(null);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
      setIsConnected(false);
    });

    // Room events
    socket.on('room-joined', (data) => {
      setRoomCode(data.roomCode);
      setSocketId(data.playerId || socket.id);
      setIsHost(data.isHost);
      setRoom(data.room);
      setPlayers(data.room?.players || []);
      setGameState(data.room?.gameState || 'LOBBY');
      if (data.nickname) {
        setNickname(data.nickname);
        sessionStorage.setItem('skribbl_nickname', data.nickname);
      }
      setRoundInfo({
        currentRound: data.room?.currentRound || 1,
        totalRounds: data.room?.totalRounds || 3,
      });
      setRoomError(null);
      setQuickPlayStatus({ inQueue: false, queueLength: 0, message: '' });
      setMessages([]);
    });

    socket.on('room-error', (data) => {
      setRoomError(data.message);
      setTimeout(() => setRoomError(null), 5000);
    });

    socket.on('player-list-update', (data) => {
      setPlayers(data.players || []);
      // Check if current user was promoted to host
      const me = data.players?.find(p => p.id === socket.id);
      if (me && me.isHost) {
        setIsHost(true);
      }
    });

    socket.on('quick-play-status', (data) => {
      setQuickPlayStatus(data);
    });

    // Game lifecycle events
    socket.on('game-starting', (data) => {
      setGameState('STARTING');
      setRoundInfo(prev => ({
        ...prev,
        totalRounds: data.totalRounds,
        currentRound: data.currentRound,
      }));
      setMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        type: 'system',
        text: `Game starting! Get ready for ${data.totalRounds} rounds!`,
      }]);
    });

    // Drawer gets 3 choices
    socket.on('round-start-drawer', (data) => {
      setGameState('SELECTING_WORD');
      setDrawerId(socket.id);
      setDrawerName(data.drawerName);
      setWordChoices(data.wordChoices);
      setCurrentWord('');
      setWordHint('');
      setTimeRemaining(data.timeLimit);
      setRoundEndData(null);
      setRoundInfo(prev => ({
        ...prev,
        currentRound: data.round,
        totalRounds: data.totalRounds,
      }));
    });

    // Guessers wait for drawer
    socket.on('round-start-guess', (data) => {
      setGameState('SELECTING_WORD');
      setDrawerId(data.drawerId);
      setDrawerName(data.drawerName);
      setWordChoices([]);
      setCurrentWord('');
      setWordHint('Choosing a word...');
      setTimeRemaining(data.timeLimit);
      setRoundEndData(null);
      setRoundInfo(prev => ({
        ...prev,
        currentRound: data.round,
        totalRounds: data.totalRounds,
      }));
    });

    // Drawer locked in word
    socket.on('drawer-word-confirmed', (data) => {
      setGameState('DRAWING');
      setCurrentWord(data.word);
      setTimeRemaining(data.roundDuration);
      setWordHint(data.word.toUpperCase());
    });

    // Guesser receives blanks
    socket.on('drawer-chose-word', (data) => {
      setGameState('DRAWING');
      setCurrentWord('');
      setWordHint(data.hint);
      setTimeRemaining(data.roundDuration);
    });

    socket.on('hint-update', (data) => {
      setWordHint(data.hint);
    });

    socket.on('timer-tick', (data) => {
      setTimeRemaining(data.secondsRemaining);
    });

    socket.on('correct-guess-private', (data) => {
      setCurrentWord(data.word);
      setWordHint(data.word.toUpperCase());
      setMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        type: 'success',
        text: `You guessed the word! (+${data.pointsGained} pts)`,
      }]);
    });

    socket.on('player-guessed', (data) => {
      if (data.playerId !== socket.id) {
        setMessages(prev => [...prev, {
          id: Date.now() + Math.random(),
          type: 'success',
          text: `${data.playerName} guessed the word! (+${data.pointsGained} pts)`,
        }]);
      }
    });

    socket.on('chat-message', (msg) => {
      setMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        ...msg,
      }]);
    });

    socket.on('round-end', (data) => {
      setGameState('ROUND_END');
      setRoundEndData(data);
      setCurrentWord(data.word);
      setWordHint(data.word.toUpperCase());
      setMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        type: 'system',
        text: `Round Over! The word was "${data.word.toUpperCase()}".`,
      }]);
    });

    socket.on('game-end', (data) => {
      setGameState('GAME_END');
      setGameEndData(data);
    });

    socket.on('return-to-lobby', (data) => {
      setGameState('LOBBY');
      setRoom(data.room);
      setRoundEndData(null);
      setGameEndData(null);
      setCurrentWord('');
      setWordHint('');
      setWordChoices([]);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Action methods
  const createRoom = (name, rounds = 3) => {
    if (!socketRef.current) return;
    const finalName = name.trim() || 'Host';
    setNickname(finalName);
    sessionStorage.setItem('skribbl_nickname', finalName);
    socketRef.current.emit('create-room', { nickname: finalName, rounds });
  };

  const joinRoom = (code, name) => {
    if (!socketRef.current) return;
    const finalName = name.trim() || 'Player';
    setNickname(finalName);
    sessionStorage.setItem('skribbl_nickname', finalName);
    socketRef.current.emit('join-room', { roomCode: code.toUpperCase(), nickname: finalName });
  };

  const quickPlay = (name) => {
    if (!socketRef.current) return;
    const finalName = name.trim() || 'Player';
    setNickname(finalName);
    sessionStorage.setItem('skribbl_nickname', finalName);
    socketRef.current.emit('quick-play', { nickname: finalName });
  };

  const cancelQuickPlay = () => {
    if (socketRef.current) {
      socketRef.current.emit('cancel-quick-play');
    }
  };

  const startGame = () => {
    if (socketRef.current) {
      socketRef.current.emit('start-game');
    }
  };

  const selectWord = (word) => {
    if (socketRef.current) {
      socketRef.current.emit('select-word', { word });
    }
  };

  const submitGuess = (text) => {
    if (socketRef.current) {
      socketRef.current.emit('submit-guess', { text });
    }
  };

  const playAgain = () => {
    if (socketRef.current) {
      socketRef.current.emit('play-again');
    }
  };

  const leaveRoom = () => {
    window.location.reload();
  };

  const isDrawer = socketId === drawerId;

  return (
    <SocketContext.Provider
      value={{
        socket: socketRef.current,
        isConnected,
        socketId,
        nickname,
        setNickname,
        roomCode,
        isHost,
        room,
        players,
        gameState,
        roomError,
        quickPlayStatus,
        drawerId,
        drawerName,
        isDrawer,
        wordChoices,
        currentWord,
        wordHint,
        timeRemaining,
        roundInfo,
        roundEndData,
        gameEndData,
        messages,
        createRoom,
        joinRoom,
        quickPlay,
        cancelQuickPlay,
        startGame,
        selectWord,
        submitGuess,
        playAgain,
        leaveRoom,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
