import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  username: {
    type: String,
    required: true,
  },
  gameId: {
    type: String,
    required: true,
  },
  predictedWinner: {
    type: String,
    required: true,
    enum: ['white', 'black', 'draw'],
  },
  wager: {
    type: Number,
    required: true,
    min: 1,
  },
  moveCount: {
    type: Number,
    required: true,
  },
  multiplier: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'won', 'lost'],
    default: 'pending',
  },
  pointsWon: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

predictionSchema.index({ userId: 1, gameId: 1 }, { unique: true });

const Prediction = mongoose.model('Prediction', predictionSchema);
export default Prediction;
