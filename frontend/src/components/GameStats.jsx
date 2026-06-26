import React, { useEffect, useState } from 'react';
import { ExternalLink, Users, Calendar } from 'lucide-react';

const formatTime = (timeInSeconds) => {
  if (timeInSeconds < 0) return '00:00';
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = timeInSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const GameStats = ({ activeGame }) => {
  const [whiteTime, setWhiteTime] = useState(180);
  const [blackTime, setBlackTime] = useState(180);

  // Parse whose turn it is from the FEN
  const activeColor = activeGame?.fen ? activeGame.fen.split(' ')[1] : 'w';

  // Sync clocks when game data comes from server
  useEffect(() => {
    if (activeGame?.clocks) {
      setWhiteTime(activeGame.clocks.white);
      setBlackTime(activeGame.clocks.black);
    }
  }, [activeGame]);

  // Tick down clocks locally for real-time smoothness
  useEffect(() => {
    if (!activeGame) return;
    
    const interval = setInterval(() => {
      if (activeColor === 'w') {
        setWhiteTime(prev => Math.max(0, prev - 1));
      } else {
        setBlackTime(prev => Math.max(0, prev - 1));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeColor, activeGame]);

  if (!activeGame) {
    return (
      <div className="panel stats-panel flex items-center justify-center">
        <p className="text-gray-400">Loading game metrics...</p>
      </div>
    );
  }

  // Display only the last 10 moves
  const recentMoves = activeGame.moves ? activeGame.moves.slice(-10) : [];

  return (
    <div className="panel stats-panel">
      <div className="panel-header">
        <Users className="panel-icon text-pink-400" />
        <h2>Live Match Info</h2>
      </div>

      <div className="players-matchup">
        {/* White Player */}
        <div className={`player-card ${activeColor === 'w' ? 'is-active' : ''}`}>
          <div className="player-details">
            <span className="player-color-dot white-dot" />
            <span className="player-name text-ellipsis">{activeGame.whitePlayer}</span>
            <span className="player-rating font-mono">({activeGame.whiteRating})</span>
          </div>
          <div className="player-clock font-mono">
            {formatTime(whiteTime)}
          </div>
        </div>

        <div className="vs-divider select-none">VS</div>

        {/* Black Player */}
        <div className={`player-card ${activeColor === 'b' ? 'is-active' : ''}`}>
          <div className="player-details">
            <span className="player-color-dot black-dot" />
            <span className="player-name text-ellipsis">{activeGame.blackPlayer}</span>
            <span className="player-rating font-mono">({activeGame.blackRating})</span>
          </div>
          <div className="player-clock font-mono">
            {formatTime(blackTime)}
          </div>
        </div>
      </div>

      <div className="game-metadata">
        <div className="metadata-row">
          <Calendar size={15} className="mr-2 text-gray-400" />
          <span>Move Count: <strong>{activeGame.moveCount || 0}</strong></span>
        </div>
        <div className="metadata-row">
          <ExternalLink size={15} className="mr-2 text-gray-400" />
          <a 
            href={`https://lichess.org/${activeGame.gameId}`} 
            target="_blank" 
            rel="noopener noreferrer"
            className="lichess-link hover:underline flex items-center"
          >
            Watch on Lichess.org <ExternalLink size={12} className="ml-1" />
          </a>
        </div>
      </div>

      <div className="move-history-log">
        <h3>Move Log (recent)</h3>
        <div className="moves-grid">
          {recentMoves.length <= 1 ? (
            <span className="no-moves">No moves recorded yet</span>
          ) : (
            recentMoves.map((move, index) => {
              if (move === 'start') return null;
              const moveNum = Math.floor((index + 1) / 2) + 1;
              const isWhiteMove = index % 2 === 1;
              return (
                <span key={index} className="move-tag font-mono">
                  {isWhiteMove ? `${moveNum}.` : ''} {move}
                </span>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default GameStats;
