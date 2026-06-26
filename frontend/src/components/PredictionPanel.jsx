import React, { useState } from 'react';
import { Shield, Sparkles, Coins, HelpCircle } from 'lucide-react';


const localCalculateMultiplier = (predictedWinner, moveCount) => {
  if (predictedWinner === 'draw') {
    return Math.round((3.5 + Math.max(0, (60 - moveCount) * 0.08)) * 100) / 100;
  } else {
    return Math.round((2.0 + Math.max(0, (60 - moveCount) * 0.05)) * 100) / 100;
  }
};

const PredictionPanel = ({ activeGame, user, activePrediction, onPlacePrediction }) => {
  const [wager, setWager] = useState(10);
  const [error, setError] = useState('');

  if (!activeGame) {
    return (
      <div className="panel prediction-panel flex items-center justify-center">
        <p className="text-gray-400">Waiting for live game feed...</p>
      </div>
    );
  }

  const moveCount = activeGame.moveCount || 0;
  const whiteMult = localCalculateMultiplier('white', moveCount);
  const blackMult = localCalculateMultiplier('black', moveCount);
  const drawMult = localCalculateMultiplier('draw', moveCount);

  const handlePredict = (winnerChoice) => {
    setError('');
    const parsedWager = parseInt(wager, 10);
    
    if (isNaN(parsedWager) || parsedWager <= 0) {
      setError('Please enter a valid positive wager.');
      return;
    }
    
    if (parsedWager > user.score) {
      setError(`Insufficient points. Your balance is ${user.score} pts.`);
      return;
    }

    onPlacePrediction(winnerChoice, parsedWager);
  };

  // If there's an active prediction, show lock screen
  if (activePrediction) {
    const potentialPayout = Math.round(activePrediction.wager * activePrediction.multiplier);
    const choiceName = activePrediction.predictedWinner === 'white' 
      ? 'White Wins' 
      : activePrediction.predictedWinner === 'black' 
        ? 'Black Wins' 
        : 'Draw';
        
    return (
      <div className="panel prediction-panel prediction-locked">
        <div className="panel-header">
          <Shield className="panel-icon text-amber-500" />
          <h2>Prediction Locked</h2>
        </div>
        <div className="locked-content">
          <div className="locked-badge">
            <Sparkles className="spark-icon" /> Locked on Move {activePrediction.moveCount}
          </div>
          <div className="detail-row">
            <span className="label">Your Forecast:</span>
            <span className={`val choice-${activePrediction.predictedWinner}`}>{choiceName}</span>
          </div>
          <div className="detail-row">
            <span className="label">Points Wagered:</span>
            <span className="val">{activePrediction.wager} pts</span>
          </div>
          <div className="detail-row">
            <span className="label">Odds Multiplier:</span>
            <span className="val font-mono">{activePrediction.multiplier}x</span>
          </div>
          <div className="divider" />
          <div className="detail-row payout-row">
            <span className="label">Potential Payout:</span>
            <span className="val payout-val font-mono text-emerald-400">+{potentialPayout} pts</span>
          </div>
        </div>
        <div className="locked-footer">
          <p>Awaiting game resolution. Points will settle automatically when a new game starts.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="panel prediction-panel">
      <div className="panel-header">
        <Coins className="panel-icon text-indigo-400" />
        <h2>Lock Your Forecast</h2>
      </div>
      
      <div className="user-score-box">
        <span>Your Balance:</span>
        <strong className="font-mono text-indigo-400">{user.score} pts</strong>
      </div>

      <div className="prediction-form">
        <div className="wager-input-group">
          <label htmlFor="wager-amount">Wager Amount</label>
          <div className="input-with-buttons">
            <button type="button" onClick={() => setWager(Math.max(5, wager - 10))}>-10</button>
            <input 
              id="wager-amount"
              type="number" 
              value={wager} 
              onChange={(e) => setWager(Math.max(1, parseInt(e.target.value, 10) || 0))}
              min="1"
              max={user.score}
            />
            <button type="button" onClick={() => setWager(Math.min(user.score, wager + 10))}>+10</button>
          </div>
          {error && <p className="error-message">{error}</p>}
        </div>

        <div className="forecast-options">
          <button 
            type="button" 
            className="forecast-btn btn-white"
            onClick={() => handlePredict('white')}
          >
            <span className="choice-label">White Wins</span>
            <span className="multiplier-badge font-mono">{whiteMult}x</span>
            <span className="payout-hint font-mono">Payout: +{Math.round(wager * whiteMult)}</span>
          </button>
          
          <button 
            type="button" 
            className="forecast-btn btn-black"
            onClick={() => handlePredict('black')}
          >
            <span className="choice-label">Black Wins</span>
            <span className="multiplier-badge font-mono">{blackMult}x</span>
            <span className="payout-hint font-mono">Payout: +{Math.round(wager * blackMult)}</span>
          </button>
          
          <button 
            type="button" 
            className="forecast-btn btn-draw"
            onClick={() => handlePredict('draw')}
          >
            <span className="choice-label">Draw</span>
            <span className="multiplier-badge font-mono">{drawMult}x</span>
            <span className="payout-hint font-mono">Payout: +{Math.round(wager * drawMult)}</span>
          </button>
        </div>
      </div>

      <div className="multiplier-rules">
        <HelpCircle className="info-icon" />
        <p>Multiplier decreases as the game moves forward (base odds: 2.0x, draw: 3.5x). Make predictions early for higher returns!</p>
      </div>
    </div>
  );
};

export default PredictionPanel;
