import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../hooks/useWeb3';
import '../style/Dashboard.css';

const Dashboard = ({ onSelectPoll, onCreatePoll }) => {
  const { contract, account, isConnected } = useWeb3();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all'); // all, active, ended

  useEffect(() => {
    if (contract && isConnected) {
      fetchPolls();
    }
  }, [contract, isConnected]);

  const fetchPolls = async () => {
    setLoading(true);
    try {
      const pollCount = await contract.pollCount();
      const totalPolls = Number(pollCount);

      console.log(`Total polls: ${totalPolls}`);

      if (totalPolls === 0) {
        setPolls([]);
        return;
      }

      const pollsData = [];

      for (let i = 0; i < totalPolls; i++) {
        try {
          const pollInfo = await contract.getPollInfo(i);
          const pollOptions = await contract.getPollOptions(i);
          const pollResults = await contract.getPollResults(i);

          const totalVotes = pollResults.reduce((sum, votes) => sum + Number(votes), 0);
          const endTime = Number(pollInfo[2]);
          const currentTime = Math.floor(Date.now() / 1000);

          pollsData.push({
            id: i,
            question: pollInfo[0],
            creator: pollInfo[1],
            endTime,
            isActive: currentTime < endTime, // ✅ hitung manual
            totalVotes,
            options: pollOptions,
            results: pollResults.map(r => Number(r))
          });
        } catch (error) {
          console.error(`Error fetching poll ${i}:`, error);
        }
      }

      setPolls(pollsData.reverse()); // newest first
    } catch (error) {
      console.error('Error fetching polls:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredPolls = polls.filter(poll => {
    if (filter === 'active') return poll.isActive;
    if (filter === 'ended') return !poll.isActive;
    return true;
  });

  const formatAddress = (address) => `${address.slice(0, 6)}...${address.slice(-4)}`;

  const formatTimeRemaining = (endTime) => {
    const now = Math.floor(Date.now() / 1000);
    const remaining = endTime - now;

    if (remaining <= 0) return 'Ended';

    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);

    if (days > 0) return `${days}d ${hours}h remaining`;
    if (hours > 0) return `${hours}h ${minutes}m remaining`;
    return `${minutes}m remaining`;
  };

  if (!isConnected) {
    return (
      <div className="dashboard">
        <div className="connect-prompt">
          <div className="connect-card">
            <h2>🔐 Connect Your Wallet</h2>
            <p>Please connect your wallet to view and participate in polls.</p>
            <div className="features">
              <div className="feature"><span className="feature-icon">🗳️</span> <span>Create & Vote on Polls</span></div>
              <div className="feature"><span className="feature-icon">🔒</span> <span>Secure Blockchain Voting</span></div>
              <div className="feature"><span className="feature-icon">📊</span> <span>Real-time Results</span></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="header-text">
          <h1>Voting Dashboard</h1>
          <p>Create polls and vote on important decisions</p>
        </div>
        <button className="create-poll-btn" onClick={onCreatePoll}>
          <span>➕</span> Create New Poll
        </button>
      </div>

      <div className="dashboard-controls">
        <div className="filter-buttons">
          <button className={`filter-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
            All Polls ({polls.length})
          </button>
          <button className={`filter-btn ${filter === 'active' ? 'active' : ''}`} onClick={() => setFilter('active')}>
            Active ({polls.filter(p => p.isActive).length})
          </button>
          <button className={`filter-btn ${filter === 'ended' ? 'active' : ''}`} onClick={() => setFilter('ended')}>
            Ended ({polls.filter(p => !p.isActive).length})
          </button>
        </div>
        <button className="refresh-btn" onClick={fetchPolls} disabled={loading}>
          {loading ? '🔄' : '↻'} Refresh
        </button>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading polls...</p>
        </div>
      ) : filteredPolls.length === 0 ? (
        <div className="empty-state">
          <div className="empty-card">
            <span className="empty-icon">📝</span>
            <h3>No polls found</h3>
            <p>
              {filter === 'all' ? "Be the first to create a poll!" : `No ${filter} polls available.`}
            </p>
            {filter === 'all' && (
              <button className="create-poll-btn" onClick={onCreatePoll}>
                Create Your First Poll
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="polls-grid">
          {filteredPolls.map(poll => (
            <div key={poll.id} className={`poll-card ${!poll.isActive ? 'ended' : ''}`} onClick={() => onSelectPoll(poll)}>
              <div className="poll-status">
                <span className={`status-badge ${poll.isActive ? 'active' : 'ended'}`}>
                  {poll.isActive ? '🟢 Active' : '🔴 Ended'}
                </span>
                <span className="poll-id">#{poll.id}</span>
              </div>
              <h3 className="poll-question">{poll.question}</h3>
              <div className="poll-options">
                <div className="options-preview">
                  {/* {poll.options.slice(0, 2).map((option, idx) => (
                    <span key={idx} className="option-tag">{option}</span>
                  ))}
                  {poll.options.length > 2 && (
                    <span className="more-options">+{poll.options.length - 2} more</span>
                  )} */}
                </div>
              </div>
              <div className="poll-meta">
                <div className="meta-item">
                  <span className="meta-label">Creator:</span>
                  <span className="meta-value">
                    {poll.creator.toLowerCase() === account.toLowerCase() ? 'You' : formatAddress(poll.creator)}
                  </span>
                </div>
                <div className="meta-item">
                  <span className="meta-label">Votes:</span>
                  <span className="meta-value">{poll.totalVotes}</span>
                </div>
                <div className="meta-item">
                  <span className="meta-label">Status:</span>
                  <span className={`meta-value ${poll.isActive ? 'active-text' : 'ended-text'}`}>
                    {formatTimeRemaining(poll.endTime)}
                  </span>
                </div>
              </div>
              <div className="poll-actions">
                <button className="view-poll-btn">
                  {poll.isActive ? '🗳️ Vote Now' : '📊 View Results'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
