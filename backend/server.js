import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/User.js';
import Game from './models/Game.js';
import Prediction from './models/Prediction.js';
import { 
  startLichessStream, 
  getActiveGame, 
  calculateMultiplier 
} from './services/lichessStream.js';

dotenv.config();

// Connect to Database
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// REST Endpoints

// 1. User Login (username-only, password-less)
app.post('/api/users/login', async (req, res) => {
  const { username } = req.body;
  if (!username || !username.trim()) {
    return res.status(400).json({ error: 'Username is required' });
  }
  
  const cleanUsername = username.trim().toLowerCase();
  
  try {
    let user = await User.findOne({ username: cleanUsername });
    if (!user) {
      user = new User({ username: cleanUsername, score: 100 });
      await user.save();
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Fetch Leaderboard
app.get('/api/users/leaderboard', async (req, res) => {
  try {
    const topUsers = await User.find().sort({ score: -1 }).limit(10);
    res.json(topUsers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Fetch Active Game
app.get('/api/games/active', (req, res) => {
  const game = getActiveGame();
  if (!game) {
    return res.status(404).json({ error: 'No live game streaming currently' });
  }
  res.json(game);
});

// 4. Place Prediction / Lock in wager
app.post('/api/predictions', async (req, res) => {
  const { userId, gameId, predictedWinner, wager } = req.body;
  
  if (!userId || !gameId || !predictedWinner || !wager) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  
  const parsedWager = parseInt(wager, 10);
  if (isNaN(parsedWager) || parsedWager <= 0) {
    return res.status(400).json({ error: 'Wager must be a positive integer' });
  }
  
  if (!['white', 'black', 'draw'].includes(predictedWinner)) {
    return res.status(400).json({ error: 'Invalid prediction choice' });
  }
  
  try {
    // Check active game
    const active = getActiveGame();
    if (!active || active.gameId !== gameId) {
      return res.status(400).json({ error: 'This game is no longer active for predictions' });
    }
    
    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Check score balance
    if (user.score < parsedWager) {
      return res.status(400).json({ error: 'Insufficient score points' });
    }
    
    // Check if user already predicted on this game
    const existing = await Prediction.findOne({ userId, gameId });
    if (existing) {
      return res.status(400).json({ error: 'You have already placed a prediction on this game' });
    }
    
    const moveCount = active.moveCount || 0;
    const multiplier = calculateMultiplier(predictedWinner, moveCount);
    
    // Deduct wager from user score
    user.score -= parsedWager;
    await user.save();
    
    // Save prediction record
    const prediction = new Prediction({
      userId,
      username: user.username,
      gameId,
      predictedWinner,
      wager: parsedWager,
      moveCount,
      multiplier,
      status: 'pending'
    });
    
    await prediction.save();
    
    // Broadcast updated leaderboard
    const topUsers = await User.find().sort({ score: -1 }).limit(10);
    io.emit('leaderboardUpdate', topUsers);
    
    res.json({ prediction, userScore: user.score });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Fetch Prediction History for User
app.get('/api/predictions/user/:userId', async (req, res) => {
  try {
    const predictions = await Prediction.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(10);
    res.json(predictions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Socket.IO handlers
io.on('connection', (socket) => {
  console.log(`Socket client connected: ${socket.id}`);
  
  // Send current active game to new client immediately if available
  const active = getActiveGame();
  if (active) {
    socket.emit('gameInit', active);
  }
  
  // Send leaderboard to new client
  User.find().sort({ score: -1 }).limit(10).then(topUsers => {
    socket.emit('leaderboardUpdate', topUsers);
  });
  
  socket.on('disconnect', () => {
    console.log(`Socket client disconnected: ${socket.id}`);
  });
});

// Start listening
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  
  // Connect and start Lichess stream feed
  startLichessStream(io);
});
