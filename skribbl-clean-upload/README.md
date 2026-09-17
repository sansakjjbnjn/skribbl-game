# 🎨 Skribbl Clone - Real-Time Multiplayer Drawing & Guessing Web Game

A modern, full-stack real-time multiplayer drawing-and-guessing web application built with **React**, **Node.js**, **Express**, **Socket.io**, and **HTML5 Canvas**.

---

## 🚀 Quick Start (Running Locally)

From the project root:

```bash
# 1. Start both backend server and frontend client concurrently:
npm run dev
```

* **Frontend Client:** [http://localhost:5173](http://localhost:5173)
* **Backend Game Server:** [http://localhost:4000](http://localhost:4000)
* **Server Health Check:** [http://localhost:4000/api/health](http://localhost:4000/api/health)

---

## 🎮 How to Play & Test Multiplayer

1. **Open Host Tab:** Open [http://localhost:5173](http://localhost:5173) in your normal browser window.
   * Enter a nickname (e.g., `Alice`).
   * Select the number of rounds (e.g., 3 rounds) and click **"Create Private Room"**.
   * Copy the generated 4-letter room code (e.g., `XK9B`).
2. **Open Guest Tab:** Open an **Incognito / Private Window** (or another browser like Edge / Firefox) and go to [http://localhost:5173](http://localhost:5173).
   * Enter a different nickname (e.g., `Bob`).
   * Click **"Join with Code"**, paste the room code, and click **Join**.
3. **Start Game:** In the Host tab, click **"Start Game"**!
   * **Drawer:** Picks 1 of 3 words, selects brush colors and sizes, and draws on the canvas.
   * **Guesser:** Sees masked blanks (`_ _ _ _ _`) with periodic letter hints, and types guesses in the chat box.
   * **Scoring:** Points are awarded dynamically based on how quickly players guess the word.
4. **Quick Play:** Solo players can simply click **"Quick Play (Auto-Match)"** on the lobby screen to enter the matchmaking queue and automatically get placed into a room with random players.

---

## 🛠️ Architecture & Tech Stack

| Layer | Technology | Key Highlights |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS | High performance, instant HMR, responsive styling |
| **Canvas** | HTML5 2D Context | Normalized `0.0–1.0` coordinates for screen-resolution parity |
| **Icons & Effects** | Lucide React, Canvas-Confetti | Responsive UI icons, celebratory victory podium |
| **Real-Time Sockets** | Socket.io (Client & Server) | Event-driven rooms, auto-reconnection, heartbeats |
| **Backend** | Node.js, Express | Non-blocking I/O, authoritative timer, in-memory state |

---

## 📁 Project Structure

```
Game/
├── package.json              # Root script runner (concurrently)
├── server/                   # Backend Game Server
│   ├── src/
│   │   ├── data/words.json   # 200+ curated drawing words (easy, medium, hard)
│   │   ├── managers/
│   │   │   ├── RoomManager.js   # Room lifecycle and player rosters
│   │   │   ├── GameManager.js   # Word hints, turn loops, authoritative timer, scoring
│   │   │   └── Matchmaker.js    # Quick Play FIFO matchmaking queue
│   │   ├── socket/index.js      # Socket.io event dispatcher
│   │   └── index.js             # HTTP/Socket.io entrypoint
│   └── test-game.js          # Automated end-to-end socket smoke test
└── client/                   # Frontend SPA
    ├── src/
    │   ├── components/
    │   │   ├── Lobby/        # LobbyView, WaitingRoom
    │   │   ├── Game/         # Canvas, ChatBox, Scoreboard, WordSelector, Header
    │   │   └── Results/      # GameOverModal with podium & confetti
    │   ├── context/          # SocketContext (global socket state)
    │   └── utils/            # canvasHelpers (normalized coordinate math)
    ├── index.html
    └── vite.config.js
```

---

## 🌐 Deploying to Production (Free Tier)

### 1. Backend on Render.com (Web Service)
* Create a new **Web Service** pointing to the `server/` directory.
* Build Command: `npm install`
* Start Command: `node src/index.js`
* Set Environment Variables:
  * `PORT` = `10000`
  * `CLIENT_ORIGIN` = `https://your-frontend-app.vercel.app`

### 2. Frontend on Vercel
* Create a new project pointing to the `client/` directory.
* Framework Preset: **Vite**
* Set Environment Variable:
  * `VITE_BACKEND_URL` = `https://your-backend-app.onrender.com`
