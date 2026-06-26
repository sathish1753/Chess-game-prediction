import mongoose from 'mongoose';

const gameSchema = new mongoose.Schema({
  gameId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  whitePlayer: {
    type: String,
    required: true,
  },
  blackPlayer: {
    type: String,
    required: true,
  },
  whiteRating: {
    type: Number,
    required: true,
  },
  blackRating: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    required: true,
    enum: ['active', 'completed'],
    default: 'active',
  },
  winner: {
    type: String,
    enum: ['white', 'black', 'draw', null],
    default: null,
  },
  fenHistory: {
    type: [String],
    default: [],
  },
  moveHistory: {
    type: [String],
    default: [],
  },
  evalHistory: {
    type: [Number],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Game = mongoose.model('Game', gameSchema);
export default Game;
