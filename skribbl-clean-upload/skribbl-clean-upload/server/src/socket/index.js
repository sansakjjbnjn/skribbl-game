// socket/index.js - Socket.io event router and transport coordinator

const roomManager = require('../managers/RoomManager');
const gameManager = require('../managers/GameManager');
const matchmaker = require('../managers/Matchmaker');

function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`[Socket Connected] ID: ${socket.id}`);

    // Helper to serialize room safely (without timers or secret words)
    const getSafeRoomState = (room) => {
      const drawer = room.players[room.drawerIndex];
      return {
        code: room.code,
        totalRounds: room.totalRounds,
        currentRound: room.currentRound,
        gameState: room.gameState,
        timeRemaining: room.timeRemaining,
        drawerId: drawer ? drawer.id : null,
        drawerName: drawer ? drawer.nickname : null,
        players: room.players.map(p => ({
          id: p.id,
          nickname: p.nickname,
          score: p.score,
          isHost: p.isHost,
          hasGuessed: p.hasGuessed,
          isDrawing: drawer ? p.id === drawer.id : false,
        })),
      };
    };

    // 1. Create Room (Private)
    socket.on('create-room', ({ nickname, rounds = 3 }) => {
      try {
        const room = roomManager.createRoom({
          hostId: socket.id,
          hostNickname: nickname,
          rounds: Number(rounds) || 3,
        });

        socket.join(room.code);

        socket.emit('room-joined', {
          roomCode: room.code,
          playerId: socket.id,
          nickname: room.players[0].nickname,
          isHost: true,
          room: getSafeRoomState(room),
        });

        console.log(`[Room Created] Code: ${room.code} by ${nickname}`);
      } catch (err) {
        socket.emit('room-error', { message: 'Failed to create room.' });
      }
    });

    // 2. Join Room (via Code)
    socket.on('join-room', ({ roomCode, nickname }) => {
      try {
        const result = roomManager.joinRoom(roomCode, {
          playerId: socket.id,
          nickname,
        });

        if (result.error) {
          return socket.emit('room-error', { message: result.error });
        }

        const room = result.room;
        socket.join(room.code);

        socket.emit('room-joined', {
          roomCode: room.code,
          playerId: socket.id,
          nickname: result.player.nickname,
          isHost: result.player.isHost,
          room: getSafeRoomState(room),
        });

        // Broadcast updated players list to room
        gameManager.broadcastPlayerList(room, io);

        // Send canvas history if game is in progress
        if (room.canvasHistory.length > 0) {
          socket.emit('canvas-sync', { history: room.canvasHistory });
        }

        // Announce in chat
        io.to(room.code).emit('chat-message', {
          senderName: 'System',
          text: `${result.player.nickname} joined the room!`,
          type: 'system',
        });
      } catch (err) {
        socket.emit('room-error', { message: 'Failed to join room.' });
      }
    });

    // 3. Quick Play Matchmaking
    socket.on('quick-play', ({ nickname }) => {
      matchmaker.addToQueue(socket, nickname, io, roomManager, gameManager);
    });

    socket.on('cancel-quick-play', () => {
      matchmaker.removeFromQueue(socket.id);
      socket.emit('quick-play-status', { inQueue: false });
    });

    // 4. Start Game (Host only)
    socket.on('start-game', () => {
      const room = roomManager.getRoomByPlayerId(socket.id);
      if (!room) return;

      const player = room.players.find(p => p.id === socket.id);
      if (!player || !player.isHost) {
        return socket.emit('room-error', { message: 'Only the host can start the game.' });
      }

      const res = gameManager.startGame(room, io);
      if (res && res.error) {
        socket.emit('room-error', { message: res.error });
      }
    });

    // 5. Select Word (Drawer only)
    socket.on('select-word', ({ word }) => {
      const room = roomManager.getRoomByPlayerId(socket.id);
      if (!room || room.gameState !== 'SELECTING_WORD') return;

      const drawer = room.players[room.drawerIndex];
      if (!drawer || drawer.id !== socket.id) return;

      gameManager.setWordAndStartDrawing(room, word, io);
    });

    // 6. Draw Stroke (Drawer only)
    socket.on('draw-stroke', (strokeData) => {
      const room = roomManager.getRoomByPlayerId(socket.id);
      if (!room || room.gameState !== 'DRAWING') return;

      const drawer = room.players[room.drawerIndex];
      if (!drawer || drawer.id !== socket.id) return;

      // Save to canvas history
      room.canvasHistory.push(strokeData);

      // Broadcast to all other players in room
      socket.to(room.code).emit('draw-stroke', strokeData);
    });

    // 7. Clear Canvas (Drawer only)
    socket.on('clear-canvas', () => {
      const room = roomManager.getRoomByPlayerId(socket.id);
      if (!room || room.gameState !== 'DRAWING') return;

      const drawer = room.players[room.drawerIndex];
      if (!drawer || drawer.id !== socket.id) return;

      room.canvasHistory = [];
      io.to(room.code).emit('clear-canvas');
    });

    // 8. Submit Guess or Chat
    socket.on('submit-guess', ({ text }) => {
      if (!text || typeof text !== 'string') return;
      const cleanText = text.trim();
      if (!cleanText) return;

      const room = roomManager.getRoomByPlayerId(socket.id);
      if (!room) return;

      const player = room.players.find(p => p.id === socket.id);
      if (!player) return;

      if (room.gameState === 'LOBBY' || room.gameState === 'GAME_END') {
        io.to(room.code).emit('chat-message', {
          senderName: player.nickname,
          text: cleanText,
          type: 'chat',
        });
        return;
      }

      gameManager.handleGuess(room, player, cleanText, io);
    });

    // 9. Play Again / Rematch
    socket.on('play-again', () => {
      const room = roomManager.getRoomByPlayerId(socket.id);
      if (!room) return;

      const player = room.players.find(p => p.id === socket.id);
      if (!player || !player.isHost) return;

      room.gameState = 'LOBBY';
      room.currentRound = 1;
      room.drawerIndex = 0;
      room.canvasHistory = [];
      room.players.forEach(p => {
        p.score = 0;
        p.hasGuessed = false;
      });

      io.to(room.code).emit('return-to-lobby', {
        room: getSafeRoomState(room),
      });
      gameManager.broadcastPlayerList(room, io);
    });

    // 10. Disconnection handling
    socket.on('disconnect', () => {
      console.log(`[Socket Disconnected] ID: ${socket.id}`);

      // If in matchmaking queue, remove
      matchmaker.removeFromQueue(socket.id);

      const res = roomManager.removePlayer(socket.id);
      if (!res) return;

      const { room, removedPlayer, roomDeleted } = res;
      if (roomDeleted) {
        console.log(`[Room Deleted] Room was empty.`);
        return;
      }

      if (room) {
        io.to(room.code).emit('chat-message', {
          senderName: 'System',
          text: `${removedPlayer.nickname} left the room.`,
          type: 'system',
        });

        gameManager.broadcastPlayerList(room, io);

        // If removed player was drawer, handle turn skip
        gameManager.handleDrawerDisconnect(room, socket.id, io);

        // If only 1 player remains and game is running, return to lobby
        if (room.players.length < 2 && room.gameState !== 'LOBBY') {
          if (room.timerIntervalId) {
            clearInterval(room.timerIntervalId);
            room.timerIntervalId = null;
          }
          room.gameState = 'LOBBY';
          io.to(room.code).emit('chat-message', {
            senderName: 'System',
            text: 'Not enough players to continue. Returning to lobby...',
            type: 'system',
          });
          io.to(room.code).emit('return-to-lobby', { room: getSafeRoomState(room) });
        }
      }
    });
  });
}

module.exports = registerSocketHandlers;
