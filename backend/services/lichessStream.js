import https from 'https';
import axios from 'axios';
import Game from '../models/Game.js';
import Prediction from '../models/Prediction.js';
import User from '../models/User.js';
import { evaluatePosition } from './evaluator.js';

let activeGame = null;

// Calculate multiplier dynamically based on move count and prediction
export const calculateMultiplier = (predictedWinner, moveCount) => {
  if (predictedWinner === 'draw') {
    // Draws are harder to predict, higher reward
    return Math.round((3.5 + Math.max(0, (60 - moveCount) * 0.08)) * 100) / 100;
  } else {
    // White / Black wins
    return Math.round((2.0 + Math.max(0, (60 - moveCount) * 0.05)) * 100) / 100;
  }
};

const resolveGamePredictions = async (gameId, io) => {
  console.log(`Scheduling resolution for game ${gameId} in 5 seconds...`);
  
  setTimeout(async () => {
    try {
      // Fetch final game data from Lichess public API
      const response = await axios.get(`https://lichess.org/api/game/${gameId}`, {
        headers: { Accept: 'application/json' }
      });
      
      const gameData = response.data;
      const winner = gameData.winner || 'draw'; // white, black, or draw (if undefined)
      const status = gameData.status; // mate, resign, outoftime, draw, stalemate, etc.
      
      console.log(`Game ${gameId} finished. Winner: ${winner}, Status: ${status}`);
      
      // Update Game record in DB
      await Game.findOneAndUpdate(
        { gameId },
        { status: 'completed', winner }
      );
      
      // Find all pending predictions for this game
      const predictions = await Prediction.find({ gameId, status: 'pending' });
      const resolutionDetails = [];
      
      for (const pred of predictions) {
        const isCorrect = pred.predictedWinner === winner;
        pred.status = isCorrect ? 'won' : 'lost';
        
        if (isCorrect) {
          const payout = Math.round(pred.wager * pred.multiplier);
          pred.pointsWon = payout;
          
          // Credit points to user
          await User.findByIdAndUpdate(pred.userId, { $inc: { score: payout } });
          resolutionDetails.push({
            username: pred.username,
            predictedWinner: pred.predictedWinner,
            wager: pred.wager,
            payout,
            status: 'won'
          });
        } else {
          pred.pointsWon = 0;
          resolutionDetails.push({
            username: pred.username,
            predictedWinner: pred.predictedWinner,
            wager: pred.wager,
            payout: 0,
            status: 'lost'
          });
        }
        await pred.save();
      }
      
      // Broadcast game finish and prediction resolutions to clients
      io.emit('gameCompleted', { gameId, winner, status, resolutionDetails });
      
      // Send updated leaderboard
      const topUsers = await User.find().sort({ score: -1 }).limit(10);
      io.emit('leaderboardUpdate', topUsers);
      
    } catch (err) {
      console.error(`Failed to resolve predictions for game ${gameId}:`, err.message);
    }
  }, 5000); // 5s buffer to allow Lichess DB to populate final values
};

const handleStreamEvent = async (event, io) => {
  const { t, d } = event;
  
  if (t === 'featured') {
    const newGameId = d.id;
    
    // If we have an active game and the ID changed, settle the previous one
    if (activeGame && activeGame.gameId !== newGameId) {
      console.log(`Game changed from ${activeGame.gameId} to ${newGameId}`);
      await resolveGamePredictions(activeGame.gameId, io);
    }
    
    const players = d.players || [];
    const whitePlayer = players.find(p => p.color === 'white');
    const blackPlayer = players.find(p => p.color === 'black');
    
    const whiteName = whitePlayer?.user?.name || whitePlayer?.user?.id || 'Anonymous';
    const blackName = blackPlayer?.user?.name || blackPlayer?.user?.id || 'Anonymous';
    
    const whiteRating = whitePlayer?.rating || 1500;
    const blackRating = blackPlayer?.rating || 1500;
    
    const initialEval = evaluatePosition(d.fen);
    
    // Create new Game in Database if not existing
    let dbGame = await Game.findOne({ gameId: newGameId });
    if (!dbGame) {
      dbGame = new Game({
        gameId: newGameId,
        whitePlayer: whiteName,
        blackPlayer: blackName,
        whiteRating,
        blackRating,
        status: 'active',
        fenHistory: [d.fen],
        moveHistory: ['start'],
        evalHistory: [initialEval]
      });
      await dbGame.save();
    }
    
    activeGame = {
      gameId: newGameId,
      whitePlayer: whiteName,
      blackPlayer: blackName,
      whiteRating,
      blackRating,
      fen: d.fen,
      clocks: {
        white: whitePlayer?.seconds || 180,
        black: blackPlayer?.seconds || 180
      },
      evaluation: initialEval,
      moveCount: dbGame.moveHistory.length - 1,
      moves: dbGame.moveHistory
    };
    
    console.log(`Active Game: ${whiteName} vs ${blackName} (${newGameId})`);
    io.emit('gameInit', activeGame);
    
  } else if (t === 'fen') {
    if (!activeGame) return;
    
    const currentEval = evaluatePosition(d.fen);
    activeGame.fen = d.fen;
    activeGame.evaluation = currentEval;
    activeGame.clocks = {
      white: d.wc,
      black: d.bc
    };
    
    // Record move
    if (d.lm) {
      activeGame.moves.push(d.lm);
      activeGame.moveCount = activeGame.moves.length - 1;
    }
    
    // Update Game record in DB
    await Game.findOneAndUpdate(
      { gameId: activeGame.gameId },
      { 
        $push: { 
          fenHistory: d.fen,
          moveHistory: d.lm || '?',
          evalHistory: currentEval
        }
      }
    );
    
    io.emit('gameUpdate', {
      fen: d.fen,
      lastMove: d.lm,
      clocks: activeGame.clocks,
      evaluation: currentEval,
      moveCount: activeGame.moveCount,
      moves: activeGame.moves
    });
  }
};

export const startLichessStream = (io) => {
  const connectStream = () => {
    console.log('Initiating Lichess TV stream feed...');
    const options = {
      headers: {
        'User-Agent': 'Forecast Chess Predictor/1.0'
      }
    };
    
    https.get('https://lichess.org/api/tv/feed', options, (res) => {
      let buffer = '';
      
      res.on('data', async (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop(); // retain partial line
        
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event = JSON.parse(line);
            await handleStreamEvent(event, io);
          } catch (err) {
            console.error('Error handling stream event:', err.message);
          }
        }
      });
      
      res.on('end', () => {
        console.warn('Lichess TV stream ended. Retrying connection in 5 seconds...');
        setTimeout(connectStream, 5000);
      });
      
      res.on('error', (err) => {
        console.error('Lichess TV stream error:', err.message);
        res.destroy();
        setTimeout(connectStream, 5000);
      });
    }).on('error', (err) => {
      console.error('Lichess TV HTTP connection error:', err.message);
      setTimeout(connectStream, 5000);
    });
  };
  
  connectStream();
};

export const getActiveGame = () => activeGame;
