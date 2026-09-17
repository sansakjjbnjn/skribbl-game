// RoomManager.js - Manages in-memory room lifecycle and player rosters

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // excluding ambiguous chars 0/O, 1/I

function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
  }
  return code;
}

class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.playerToRoom = new Map(); // socketId -> roomCode
  }

  createRoom({ hostId, hostNickname, rounds = 3, isPublic = false, maxPlayers = 8 }) {
    // If socket was in another room, leave it first
    this.removePlayer(hostId);

    let code = generateRoomCode();
    while (this.rooms.has(code)) {
      code = generateRoomCode();
    }

    const host = {
      id: hostId,
      nickname: (hostNickname || 'Host').trim().substring(0, 16),
      score: 0,
      isHost: true,
      hasGuessed: false,
      connected: true,
    };

    const room = {
      code,
      isPublic,
      maxPlayers: Math.min(Math.max(Number(maxPlayers) || 8, 2), 16),
      totalRounds: Math.min(Math.max(Number(rounds) || 3, 1), 10),
      currentRound: 1,
      drawerIndex: 0,
      gameState: 'LOBBY', // 'LOBBY' | 'SELECTING_WORD' | 'DRAWING' | 'ROUND_END' | 'GAME_END'
      currentWord: '',
      wordHint: '',
      wordChoices: [],
      roundDuration: 60,
      timeRemaining: 60,
      timerIntervalId: null,
      players: [host],
      canvasHistory: [],
      createdAt: Date.now()
    };

    this.rooms.set(code, room);
    this.playerToRoom.set(hostId, code);

    return room;
  }

  joinRoom(code, { playerId, nickname }) {
    const cleanCode = (code || '').trim().toUpperCase();

    // If socket was already registered in a different room, clean them up first
    const previousRoomCode = this.playerToRoom.get(playerId);
    if (previousRoomCode && previousRoomCode !== cleanCode) {
      this.removePlayer(playerId);
    }

    const room = this.rooms.get(cleanCode);

    if (!room) {
      return { error: 'Room not found. Check the code and try again.' };
    }

    if (room.gameState !== 'LOBBY') {
      return { error: 'Game is already in progress.' };
    }

    if (room.players.length >= room.maxPlayers) {
      return { error: 'Room is full.' };
    }

    // Check if player is already in this room (reconnecting)
    const existingPlayer = room.players.find(p => p.id === playerId);
    if (existingPlayer) {
      existingPlayer.connected = true;
      if (nickname) {
        existingPlayer.nickname = nickname.trim().substring(0, 16);
      }
      this.playerToRoom.set(playerId, cleanCode);
      return { room, player: existingPlayer };
    }

    // Ensure unique nickname within the room
    let finalNickname = (nickname || 'Player').trim().substring(0, 16);
    const existingNames = new Set(room.players.map(p => p.nickname.toLowerCase()));
    if (existingNames.has(finalNickname.toLowerCase())) {
      let counter = 2;
      while (existingNames.has(`${finalNickname} (${counter})`.toLowerCase())) {
        counter++;
      }
      finalNickname = `${finalNickname} (${counter})`;
    }

    const newPlayer = {
      id: playerId,
      nickname: finalNickname,
      score: 0,
      isHost: false,
      hasGuessed: false,
      connected: true,
    };

    room.players.push(newPlayer);
    this.playerToRoom.set(playerId, cleanCode);

    return { room, player: newPlayer };
  }

  getRoom(code) {
    if (!code) return null;
    return this.rooms.get(code.trim().toUpperCase()) || null;
  }

  getRoomByPlayerId(playerId) {
    const code = this.playerToRoom.get(playerId);
    return code ? this.getRoom(code) : null;
  }

  removePlayer(playerId) {
    const code = this.playerToRoom.get(playerId);
    if (!code) return null;

    this.playerToRoom.delete(playerId);
    const room = this.rooms.get(code);
    if (!room) return null;

    const playerIndex = room.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return room;

    const removedPlayer = room.players[playerIndex];
    room.players.splice(playerIndex, 1);

    // If room is empty, delete it
    if (room.players.length === 0) {
      if (room.timerIntervalId) {
        clearInterval(room.timerIntervalId);
      }
      this.rooms.delete(code);
      return { room: null, removedPlayer, roomDeleted: true };
    }

    // If host left, appoint next player as host
    if (removedPlayer.isHost && room.players.length > 0) {
      room.players[0].isHost = true;
    }

    // Adjust drawerIndex if player before current drawer left
    if (playerIndex < room.drawerIndex) {
      room.drawerIndex = Math.max(0, room.drawerIndex - 1);
    } else if (room.drawerIndex >= room.players.length) {
      room.drawerIndex = 0;
    }

    return { room, removedPlayer, roomDeleted: false };
  }
}

module.exports = new RoomManager();
