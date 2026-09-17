// GameManager.js - Game loops, word banks, authoritative timers, scoring

const wordsData = require('../data/words.json');

// Levenshtein distance for close-guess detection
function levenshteinDistance(a, b) {
  const matrix = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

class GameManager {
  constructor() {
    this.words = wordsData;
  }

  // Get 3 random words for the drawer to choose from
  getRandomWordChoices() {
    const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const easy = getRandom(this.words.easy);
    const medium = getRandom(this.words.medium);
    const hard = getRandom(this.words.hard);
    return [easy, medium, hard];
  }

  // Initialize word hint representation (e.g. "_ _ _ _" with preserved spaces)
  generateMaskedHint(word, revealedIndices = new Set()) {
    return word
      .split('')
      .map((char, index) => {
        if (char === ' ') return ' ';
        if (char === '-') return '-';
        return revealedIndices.has(index) ? char : '_';
      })
      .join(' ');
  }

  startGame(room, io) {
    if (room.players.length < 2) {
      return { error: 'At least 2 players are required to start.' };
    }

    room.currentRound = 1;
    room.drawerIndex = 0;
    room.players.forEach(p => {
      p.score = 0;
      p.hasGuessed = false;
    });

    io.to(room.code).emit('game-starting', {
      totalRounds: room.totalRounds,
      currentRound: room.currentRound,
    });

    setTimeout(() => {
      this.startRound(room, io);
    }, 2000);

    return { success: true };
  }

  startRound(room, io) {
    if (!room || room.players.length === 0) return;

    // Reset round-specific states
    room.gameState = 'SELECTING_WORD';
    room.canvasHistory = [];
    room.currentWord = '';
    room.wordHint = '';
    room.revealedIndices = new Set();
    room.players.forEach(p => {
      p.hasGuessed = false;
    });

    if (room.timerIntervalId) {
      clearInterval(room.timerIntervalId);
      room.timerIntervalId = null;
    }

    const drawer = room.players[room.drawerIndex];
    if (!drawer) return;

    room.wordChoices = this.getRandomWordChoices();
    const selectionTime = 15;
    room.timeRemaining = selectionTime;

    // Notify drawer to choose word
    io.to(drawer.id).emit('round-start-drawer', {
      wordChoices: room.wordChoices,
      timeLimit: selectionTime,
      drawerName: drawer.nickname,
      round: room.currentRound,
      totalRounds: room.totalRounds,
    });

    // Notify other players that drawer is choosing
    room.players.forEach(p => {
      if (p.id !== drawer.id) {
        io.to(p.id).emit('round-start-guess', {
          drawerName: drawer.nickname,
          drawerId: drawer.id,
          round: room.currentRound,
          totalRounds: room.totalRounds,
          timeLimit: selectionTime,
        });
      }
    });

    // Broadcast updated player states (who is drawing, reset checkmarks)
    this.broadcastPlayerList(room, io);

    // Auto-select word if drawer doesn't pick within 15 seconds
    let selectTicks = selectionTime;
    room.timerIntervalId = setInterval(() => {
      selectTicks--;
      io.to(room.code).emit('timer-tick', { secondsRemaining: selectTicks, phase: 'SELECTING_WORD' });

      if (selectTicks <= 0) {
        clearInterval(room.timerIntervalId);
        room.timerIntervalId = null;
        // Auto-select random word
        const randomChoice = room.wordChoices[Math.floor(Math.random() * room.wordChoices.length)];
        this.setWordAndStartDrawing(room, randomChoice, io);
      }
    }, 1000);
  }

  setWordAndStartDrawing(room, word, io) {
    if (room.gameState !== 'SELECTING_WORD') return;

    if (room.timerIntervalId) {
      clearInterval(room.timerIntervalId);
      room.timerIntervalId = null;
    }

    room.gameState = 'DRAWING';
    room.currentWord = word.trim().toLowerCase();
    room.revealedIndices = new Set();
    room.wordHint = this.generateMaskedHint(room.currentWord, room.revealedIndices);

    const drawer = room.players[room.drawerIndex];
    room.roundDuration = 60;
    room.timeRemaining = room.roundDuration;

    // Send word confirmation to drawer
    if (drawer) {
      io.to(drawer.id).emit('drawer-word-confirmed', {
        word: room.currentWord,
        roundDuration: room.roundDuration,
      });
    }

    // Send hint (masked blanks) to guessers
    room.players.forEach(p => {
      if (!drawer || p.id !== drawer.id) {
        io.to(p.id).emit('drawer-chose-word', {
          hint: room.wordHint,
          wordLength: room.currentWord.length,
          roundDuration: room.roundDuration,
        });
      }
    });

    // Drawing Countdown Loop
    room.timerIntervalId = setInterval(() => {
      room.timeRemaining--;

      // Progressive letter hints at 40s and 20s
      if ((room.timeRemaining === 40 || room.timeRemaining === 20) && room.currentWord.length > 3) {
        this.revealRandomLetter(room);
        room.players.forEach(p => {
          if (!p.hasGuessed && (!drawer || p.id !== drawer.id)) {
            io.to(p.id).emit('hint-update', { hint: room.wordHint });
          }
        });
      }

      io.to(room.code).emit('timer-tick', {
        secondsRemaining: room.timeRemaining,
        phase: 'DRAWING',
      });

      if (room.timeRemaining <= 0) {
        this.endRound(room, io, 'time_up');
      }
    }, 1000);
  }

  revealRandomLetter(room) {
    const unrevealed = [];
    for (let i = 0; i < room.currentWord.length; i++) {
      const ch = room.currentWord[i];
      if (ch !== ' ' && ch !== '-' && !room.revealedIndices.has(i)) {
        unrevealed.push(i);
      }
    }
    if (unrevealed.length > 1) { // leave at least one letter hidden
      const randomIndex = unrevealed[Math.floor(Math.random() * unrevealed.length)];
      room.revealedIndices.add(randomIndex);
      room.wordHint = this.generateMaskedHint(room.currentWord, room.revealedIndices);
    }
  }

  handleGuess(room, player, guessText, io) {
    if (room.gameState !== 'DRAWING') {
      return { type: 'chat', text: guessText };
    }

    const drawer = room.players[room.drawerIndex];
    if (drawer && player.id === drawer.id) {
      return { type: 'system', text: 'You are drawing! You cannot guess.' };
    }

    if (player.hasGuessed) {
      // Player already guessed, don't allow them to spoil in public chat
      io.to(player.id).emit('chat-message', {
        senderName: player.nickname,
        text: guessText,
        type: 'self-guessed-chat'
      });
      return { handled: true };
    }

    const cleanGuess = guessText.trim().toLowerCase();
    const cleanWord = room.currentWord.trim().toLowerCase();

    // Check exact match
    if (cleanGuess === cleanWord) {
      player.hasGuessed = true;

      // Speed-weighted points: 100 base + up to 400 speed bonus
      const points = 100 + Math.floor((room.timeRemaining / room.roundDuration) * 400);
      player.score += points;

      // Drawer gets a 75 point bonus per guesser
      if (drawer) {
        drawer.score += 75;
      }

      // Notify the guesser privately with full revelation
      io.to(player.id).emit('correct-guess-private', {
        word: room.currentWord,
        pointsGained: points,
      });

      // Broadcast to room that player guessed it
      io.to(room.code).emit('player-guessed', {
        playerId: player.id,
        playerName: player.nickname,
        pointsGained: points,
      });

      this.broadcastPlayerList(room, io);

      // Check if all non-drawing players have guessed
      const guessers = room.players.filter(p => !drawer || p.id !== drawer.id);
      const allGuessed = guessers.length > 0 && guessers.every(p => p.hasGuessed);

      if (allGuessed) {
        this.endRound(room, io, 'all_guessed');
      }

      return { handled: true };
    }

    // Check if guess is close (1 letter off)
    if (cleanWord.length > 3 && levenshteinDistance(cleanGuess, cleanWord) === 1) {
      io.to(player.id).emit('chat-message', {
        senderName: 'System',
        text: `"${guessText}" is very close!`,
        type: 'close'
      });
    }

    // Normal chat message
    io.to(room.code).emit('chat-message', {
      senderName: player.nickname,
      text: guessText,
      type: 'chat'
    });

    return { handled: true };
  }

  endRound(room, io, reason = 'time_up') {
    if (room.timerIntervalId) {
      clearInterval(room.timerIntervalId);
      room.timerIntervalId = null;
    }

    room.gameState = 'ROUND_END';

    io.to(room.code).emit('round-end', {
      word: room.currentWord,
      reason,
      scores: room.players.map(p => ({ id: p.id, name: p.nickname, score: p.score })),
    });

    // 5-second intermission before next round or game over
    setTimeout(() => {
      this.advanceGame(room, io);
    }, 5000);
  }

  advanceGame(room, io) {
    if (!room || room.players.length === 0) return;

    // Rotate drawer
    room.drawerIndex++;

    // If all players have drawn in this round, advance the round number
    if (room.drawerIndex >= room.players.length) {
      room.drawerIndex = 0;
      room.currentRound++;
    }

    // Check if game is over
    if (room.currentRound > room.totalRounds) {
      this.endGame(room, io);
    } else {
      this.startRound(room, io);
    }
  }

  endGame(room, io) {
    if (room.timerIntervalId) {
      clearInterval(room.timerIntervalId);
      room.timerIntervalId = null;
    }

    room.gameState = 'GAME_END';

    // Sort players for podium
    const podium = [...room.players]
      .sort((a, b) => b.score - a.score)
      .map((p, idx) => ({
        rank: idx + 1,
        id: p.id,
        nickname: p.nickname,
        score: p.score,
      }));

    io.to(room.code).emit('game-end', {
      podium,
    });
  }

  broadcastPlayerList(room, io) {
    const drawer = room.players[room.drawerIndex];
    io.to(room.code).emit('player-list-update', {
      players: room.players.map(p => ({
        id: p.id,
        nickname: p.nickname,
        score: p.score,
        isHost: p.isHost,
        hasGuessed: p.hasGuessed,
        isDrawing: drawer ? p.id === drawer.id : false,
      })),
    });
  }

  handleDrawerDisconnect(room, disconnectedPlayerId, io) {
    const drawer = room.players[room.drawerIndex];
    if (drawer && drawer.id === disconnectedPlayerId) {
      if (room.timerIntervalId) {
        clearInterval(room.timerIntervalId);
        room.timerIntervalId = null;
      }

      io.to(room.code).emit('chat-message', {
        senderName: 'System',
        text: 'The drawer disconnected! Skipping to next round...',
        type: 'system',
      });

      setTimeout(() => {
        this.advanceGame(room, io);
      }, 2000);
    }
  }
}

module.exports = new GameManager();
