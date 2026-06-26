import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import { Trophy, HelpCircle, LogOut, Swords } from 'lucide-react';
import ChessBoard from './components/ChessBoard';
import EvaluationBar from './components/EvaluationBar';
import PredictionPanel from './components/PredictionPanel';
import GameStats from './components/GameStats';
import Leaderboard from './components/Leaderboard';

// Connect to Socket.IO backend directly on port 5000
const socket = io('http://localhost:5000');

function App() {
  const [user, setUser] = useState(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [activeGame, setActiveGame] = useState(null);
  const [activePrediction, setActivePrediction] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [history, setHistory] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(false);

  // Load user from LocalStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('forecast_user');
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      setUser(parsed);
      fetchUserData(parsed._id);
    }
  }, []);

  // Fetch prediction history and latest user score
  const fetchUserData = async (userId) => {
    try {
      const historyRes = await axios.get(`http://localhost:5000/api/predictions/user/${userId}`);
      setHistory(historyRes.data);
      
      // Update local storage user points if they changed
      const topUsers = await axios.get('http://localhost:5000/api/users/leaderboard');
      const foundUser = topUsers.data.find(u => u._id === userId);
      if (foundUser) {
        setUser(prev => {
          const updated = { ...prev, score: foundUser.score };
          localStorage.setItem('forecast_user', JSON.stringify(updated));
          return updated;
        });
      }
    } catch (err) {
      console.error('Error fetching user data:', err.message);
    }
  };

  // Sync active prediction for the current game
  useEffect(() => {
    if (user && activeGame && history.length > 0) {
      const match = history.find(pred => pred.gameId === activeGame.gameId && pred.status === 'pending');
      setActivePrediction(match || null);
    } else {
      setActivePrediction(null);
    }
  }, [activeGame, history, user]);

  // Toast Helper
  const showToast = (title, desc, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, desc, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // WebSocket Subscription
  useEffect(() => {
    // 1. Initial game state load
    socket.on('gameInit', (game) => {
      console.log('Game initialized:', game);
      setActiveGame(game);
      // Reset prediction since it's a new game (we will recalculate from history hook)
      setActivePrediction(null);
      showToast('New Live Match', `${game.whitePlayer} vs ${game.blackPlayer}`, 'info');
    });

    // 2. Real-time board and clock updates
    socket.on('gameUpdate', (update) => {
      setActiveGame(prev => {
        if (!prev) return null;
        return {
          ...prev,
          fen: update.fen,
          moves: update.moves || prev.moves,
          moveCount: update.moveCount,
          clocks: update.clocks,
          evaluation: update.evaluation
        };
      });
    });

    // 3. Game finished and prediction results resolution
    socket.on('gameCompleted', ({ gameId, winner, status, resolutionDetails }) => {
      console.log('Game completed:', gameId, winner);
      showToast('Game Ended', `Winner: ${winner.toUpperCase()} (${status})`, 'success');
      
      // If user was logged in, check if their prediction resolved
      if (user) {
        const userResolution = resolutionDetails.find(r => r.username === user.username);
        if (userResolution) {
          if (userResolution.status === 'won') {
            showToast(
              'Prediction Won! 🎉', 
              `Earned +${userResolution.payout} points betting on ${userResolution.predictedWinner.toUpperCase()}`,
              'success'
            );
          } else {
            showToast(
              'Prediction Lost', 
              `Lost wager of ${userResolution.wager} points. Better luck next game!`,
              'warning'
            );
          }
          // Refresh user data to sync score points
          fetchUserData(user._id);
        } else {
          fetchUserData(user._id);
        }
      }
    });

    // 4. Leaderboard Sync
    socket.on('leaderboardUpdate', (users) => {
      setLeaderboard(users);
    });

    return () => {
      socket.off('gameInit');
      socket.off('gameUpdate');
      socket.off('gameCompleted');
      socket.off('leaderboardUpdate');
    };
  }, [user]);

  // Actions
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!usernameInput.trim()) return;

    setLoading(true);
    try {
      const res = await axios.post('http://localhost:5000/api/users/login', {
        username: usernameInput.trim()
      });
      setUser(res.data);
      localStorage.setItem('forecast_user', JSON.stringify(res.data));
      setUsernameInput('');
      fetchUserData(res.data._id);
      showToast('Access Granted', `Welcome back, ${res.data.username}!`, 'success');
    } catch (err) {
      showToast('Error', err.response?.data?.error || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePlacePrediction = async (predictedWinner, wager) => {
    if (!user || !activeGame) return;

    try {
      const res = await axios.post('http://localhost:5000/api/predictions', {
        userId: user._id,
        gameId: activeGame.gameId,
        predictedWinner,
        wager
      });
      
      // Sync active state
      setActivePrediction(res.data.prediction);
      
      // Update local user points immediately
      setUser(prev => {
        const updated = { ...prev, score: res.data.userScore };
        localStorage.setItem('forecast_user', JSON.stringify(updated));
        return updated;
      });

      // Append prediction locally to history
      setHistory(prev => [res.data.prediction, ...prev]);

      showToast(
        'Forecast Locked In',
        `Placed ${wager} points on ${predictedWinner.toUpperCase()} at ${res.data.prediction.multiplier}x multiplier`,
        'success'
      );
    } catch (err) {
      showToast('Prediction Failed', err.response?.data?.error || 'Failed to submit wager', 'error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('forecast_user');
    setUser(null);
    setHistory([]);
    setActivePrediction(null);
    showToast('Logged Out', 'Your session has ended.', 'info');
  };

  // Auth Screen
  if (!user) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="flex justify-center items-center" style={{ marginBottom: '1.5rem' }}>
            <Swords size={48} className="text-indigo-500 animate-pulse" />
          </div>
          <h2>FORECAST</h2>
          <p>Live Chess Predictions Game</p>
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="username-login">Enter Username</label>
              <input 
                id="username-login"
                type="text" 
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="e.g. magnus_fan"
                maxLength={18}
                required
              />
            </div>
            <button 
              type="submit" 
              className="btn-primary" 
              disabled={loading}
            >
              {loading ? 'Entering...' : 'Enter Game'}
            </button>
          </form>
        </div>

        {/* Notifications overlay */}
        <div className="toast-container">
          {toasts.map(t => (
            <div key={t.id} className={`toast border-${t.type}`}>
              <div className="toast-content">
                <div className="toast-title">{t.title}</div>
                <div className="toast-desc">{t.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Dashboard Screen
  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo-section">
          <h1>
            <Swords size={28} className="text-indigo-400" />
            FORECAST
          </h1>
        </div>
        
        <div className="header-status">
          <div className="live-indicator">
            <span className="pulse-dot" />
            <span>Lichess Live TV</span>
          </div>

          <div className="user-badge select-none">
            <span className="username font-mono">{user.username}</span>
            <span className="points font-mono">{user.score} pts</span>
          </div>

          <button 
            type="button" 
            className="logout-btn flex items-center justify-center p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white"
            onClick={handleLogout}
            title="Log Out"
            style={{ border: 'none', cursor: 'pointer', background: 'rgba(255,255,255,0.05)', padding: '0.5rem', borderRadius: '10px' }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="dashboard-grid">
        {/* Left Side: Chess Board and evaluation bar */}
        <section className="board-column">
          <EvaluationBar 
            evaluation={activeGame ? activeGame.evaluation : 0.0} 
          />
          <ChessBoard 
            fen={activeGame ? activeGame.fen : ''} 
            lastMove={activeGame && activeGame.moves ? activeGame.moves[activeGame.moves.length - 1] : ''}
            orientation="white" 
          />
        </section>

        {/* Right Side: Prediction cards, stats and Leaderboard */}
        <aside className="sidebar-column">
          <PredictionPanel 
            activeGame={activeGame}
            user={user}
            activePrediction={activePrediction}
            onPlacePrediction={handlePlacePrediction}
          />
          
          <GameStats 
            activeGame={activeGame} 
          />

          <Leaderboard 
            leaderboard={leaderboard}
            history={history}
            currentUser={user}
          />
        </aside>
      </main>

      {/* Notifications overlay */}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className="toast">
            <div className="toast-content">
              <div className="toast-title">{t.title}</div>
              <div className="toast-desc">{t.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
