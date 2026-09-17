// Matchmaker.js - Public Quick Play FIFO queue and lobby auto-spawner

class Matchmaker {
  constructor() {
    this.queue = []; // array of { socketId, nickname, socket, joinedAt }
    this.checkInterval = null;
    this.TARGET_PLAYERS = 4;
    this.MIN_PLAYERS = 2;
    this.MAX_WAIT_MS = 6000; // 6 seconds before matching with min players
  }

  addToQueue(socket, nickname, io, roomManager, gameManager) {
    // Remove if already in queue
    this.removeFromQueue(socket.id);

    const queuedPlayer = {
      socketId: socket.id,
      nickname: (nickname || 'Player').trim().substring(0, 16),
      socket,
      joinedAt: Date.now(),
    };

    this.queue.push(queuedPlayer);

    // Notify player of their queue position
    socket.emit('quick-play-status', {
      inQueue: true,
      queueLength: this.queue.length,
      message: 'Searching for players...',
    });

    // Check if we can form an immediate room
    this.processQueue(io, roomManager, gameManager);

    // Ensure queue periodic checker is running
    if (!this.checkInterval) {
      this.checkInterval = setInterval(() => {
        this.processQueue(io, roomManager, gameManager);
      }, 1000);
    }
  }

  removeFromQueue(socketId) {
    const index = this.queue.findIndex(item => item.socketId === socketId);
    if (index !== -1) {
      this.queue.splice(index, 1);
    }
    if (this.queue.length === 0 && this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  processQueue(io, roomManager, gameManager) {
    if (this.queue.length === 0) return;

    // Notify waiting players of current count
    this.queue.forEach(item => {
      item.socket.emit('quick-play-status', {
        inQueue: true,
        queueLength: this.queue.length,
        message: `Players waiting: ${this.queue.length}/${this.TARGET_PLAYERS}`,
      });
    });

    const now = Date.now();
    const oldestWaitTime = now - this.queue[0].joinedAt;

    const canFormFullMatch = this.queue.length >= this.TARGET_PLAYERS;
    const canFormTimedMatch = this.queue.length >= this.MIN_PLAYERS && oldestWaitTime >= this.MAX_WAIT_MS;

    if (canFormFullMatch || canFormTimedMatch) {
      const matchSize = Math.min(this.queue.length, this.TARGET_PLAYERS);
      const matched = this.queue.splice(0, matchSize);

      const hostItem = matched[0];
      const room = roomManager.createRoom({
        hostId: hostItem.socketId,
        hostNickname: hostItem.nickname,
        rounds: 3,
        isPublic: true,
        maxPlayers: this.TARGET_PLAYERS,
      });

      // Join host socket
      hostItem.socket.join(room.code);
      hostItem.socket.emit('room-joined', {
        roomCode: room.code,
        playerId: hostItem.socketId,
        isHost: true,
        room: this.serializeRoom(room),
      });

      // Join subsequent players
      for (let i = 1; i < matched.length; i++) {
        const item = matched[i];
        const res = roomManager.joinRoom(room.code, {
          playerId: item.socketId,
          nickname: item.nickname,
        });

        if (res.room) {
          item.socket.join(room.code);
          item.socket.emit('room-joined', {
            roomCode: room.code,
            playerId: item.socketId,
            isHost: false,
            room: this.serializeRoom(room),
          });
        }
      }

      gameManager.broadcastPlayerList(room, io);

      // Auto-start game in 3 seconds
      io.to(room.code).emit('chat-message', {
        senderName: 'System',
        text: 'Quick Play match found! Starting game in 3 seconds...',
        type: 'system',
      });

      setTimeout(() => {
        gameManager.startGame(room, io);
      }, 3000);
    }
  }

  serializeRoom(room) {
    return {
      code: room.code,
      totalRounds: room.totalRounds,
      currentRound: room.currentRound,
      gameState: room.gameState,
      players: room.players.map(p => ({
        id: p.id,
        nickname: p.nickname,
        score: p.score,
        isHost: p.isHost,
        hasGuessed: p.hasGuessed,
      })),
    };
  }
}

module.exports = new Matchmaker();
