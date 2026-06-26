import React, { useState } from 'react';
import { Trophy, History, Award, CheckCircle2, XCircle, Clock } from 'lucide-react';

const Leaderboard = ({ leaderboard = [], history = [], currentUser }) => {
  const [activeTab, setActiveTab] = useState('leaderboard');

  return (
    <div className="panel leaderboard-panel">
      <div className="tab-headers">
        <button 
          className={`tab-btn ${activeTab === 'leaderboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('leaderboard')}
        >
          <Trophy className="tab-icon" />
          <span>Leaderboard</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History className="tab-icon" />
          <span>My History</span>
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'leaderboard' ? (
          <div className="leaderboard-list">
            {leaderboard.length === 0 ? (
              <p className="empty-message">No records found</p>
            ) : (
              leaderboard.map((user, index) => {
                const isSelf = currentUser && currentUser.username === user.username;
                const rank = index + 1;
                
                return (
                  <div key={user._id} className={`leaderboard-item ${isSelf ? 'is-self' : ''}`}>
                    <div className="rank-name">
                      <span className={`rank rank-${rank}`}>
                        {rank === 1 ? <Award className="text-yellow-400" size={18} /> : 
                         rank === 2 ? <Award className="text-gray-300" size={18} /> :
                         rank === 3 ? <Award className="text-amber-600" size={18} /> : rank}
                      </span>
                      <span className="username font-mono">{user.username}</span>
                    </div>
                    <div className="score font-mono">{user.score} pts</div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="history-list">
            {history.length === 0 ? (
              <p className="empty-message">You haven't placed any wagers yet.</p>
            ) : (
              history.map((pred) => {
                const isWon = pred.status === 'won';
                const isLost = pred.status === 'lost';
                const isPending = pred.status === 'pending';
                
                return (
                  <div key={pred._id} className="history-item">
                    <div className="history-header">
                      <span className="game-id font-mono">Game: {pred.gameId}</span>
                      <span className={`status-badge status-${pred.status}`}>
                        {isWon && <CheckCircle2 size={14} className="mr-1" />}
                        {isLost && <XCircle size={14} className="mr-1" />}
                        {isPending && <Clock size={14} className="mr-1" />}
                        {pred.status.toUpperCase()}
                      </span>
                    </div>
                    
                    <div className="history-body">
                      <div className="history-detail">
                        <span>Predict:</span>
                        <strong className={`choice-${pred.predictedWinner}`}>{pred.predictedWinner.toUpperCase()}</strong>
                      </div>
                      <div className="history-detail">
                        <span>Wager:</span>
                        <strong className="font-mono">{pred.wager} pts</strong>
                      </div>
                      <div className="history-detail">
                        <span>Odds:</span>
                        <strong className="font-mono">{pred.multiplier}x</strong>
                      </div>
                      <div className="history-detail result-col">
                        <span>Payout:</span>
                        <strong className={`font-mono ${isWon ? 'text-emerald-400' : isLost ? 'text-rose-500' : 'text-amber-500'}`}>
                          {isWon ? `+${pred.pointsWon}` : isLost ? `-${pred.wager}` : '...'}
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;
