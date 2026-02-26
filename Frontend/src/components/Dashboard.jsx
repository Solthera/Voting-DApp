import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../hooks/useWeb3';

const Dashboard = ({ onSelectPoll, onCreatePoll, isMyPollsView = false }) => {
  const { contract, account, isConnected } = useWeb3();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all'); // all, active, ended

  useEffect(() => {
    if (contract && isConnected) {
      fetchPolls();
    }
  }, [contract, isConnected, isMyPollsView]);

  const fetchPolls = async () => {
    setLoading(true);
    try {
      const pollCount = await contract.pollCount();
      const totalPolls = Number(pollCount);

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
          const creator = pollInfo[1];

          // Filter early if in My Polls view to save memory/processing
          if (isMyPollsView && creator.toLowerCase() !== account.toLowerCase()) {
            continue;
          }

          pollsData.push({
            id: i,
            question: pollInfo[0],
            creator: creator,
            endTime,
            isActive: currentTime < endTime && pollInfo[3], // pollInfo[3] is isActive from contract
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

  const handleEndPoll = async (e, pollId) => {
    e.stopPropagation(); // Don't trigger onSelectPoll
    if (!window.confirm("Are you sure you want to end this poll early?")) return;
    
    try {
      const tx = await contract.endPoll(pollId);
      await tx.wait();
      alert("Poll ended successfully!");
      fetchPolls();
    } catch (error) {
      console.error("Error ending poll:", error);
      alert("Failed to end poll. " + (error.reason || error.message));
    }
  };

  const filteredPolls = polls.filter(poll => {
    if (filter === 'active') return poll.isActive;
    if (filter === 'ended') return !poll.isActive;
    return true;
  });

  const formatAddress = (address) => `${address.slice(0, 6)}...${address.slice(-4)}`;

  const formatTimeRemaining = (endTime, isActive) => {
    if (!isActive) return 'Ended';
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
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="glass-card max-w-lg w-full p-8 text-center space-y-6">
          <div className="w-20 h-20 mx-auto bg-blue-500/10 rounded-full flex items-center justify-center">
            <span className="text-4xl">🔐</span>
          </div>
          <h2 className="text-3xl font-bold text-white">Connect Your Wallet</h2>
          <p className="text-slate-400">Please connect your wallet to view and participate in decentralized polls.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">
            {isMyPollsView ? 'My Created Polls' : 'Voting Dashboard'}
          </h1>
          <p className="text-slate-400">
            {isMyPollsView 
              ? 'Manage and monitor the polls you have deployed to the blockchain' 
              : 'Create polls and vote on important community decisions'}
          </p>
        </div>
        {!isMyPollsView && (
          <button className="btn-primary" onClick={onCreatePoll}>
            <span className="text-lg">+</span> Create New Poll
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
        <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0">
          <button 
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${filter === 'all' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-slate-900/50 text-slate-400 hover:text-slate-200'}`} 
            onClick={() => setFilter('all')}
          >
            All {isMyPollsView ? 'My ' : ''}Polls ({polls.length})
          </button>
          <button 
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${filter === 'active' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20' : 'bg-slate-900/50 text-slate-400 hover:text-slate-200'}`} 
            onClick={() => setFilter('active')}
          >
            Active ({polls.filter(p => p.isActive).length})
          </button>
          <button 
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${filter === 'ended' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/20' : 'bg-slate-900/50 text-slate-400 hover:text-slate-200'}`} 
            onClick={() => setFilter('ended')}
          >
            Ended ({polls.filter(p => !p.isActive).length})
          </button>
        </div>
        <button className="btn-secondary whitespace-nowrap shrink-0" onClick={fetchPolls} disabled={loading}>
          {loading ? <div className="spinner"></div> : '↻ Refresh'}
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="spinner w-10 h-10"></div>
          <p className="text-slate-400 font-medium">Loading polls from the blockchain...</p>
        </div>
      ) : filteredPolls.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center py-20 text-center">
          <span className="text-6xl mb-4">{isMyPollsView ? '📁' : '📝'}</span>
          <h3 className="text-2xl font-bold text-white mb-2">
            {isMyPollsView ? 'No polls created yet' : 'No polls found'}
          </h3>
          <p className="text-slate-400 mb-6">
            {isMyPollsView 
              ? "You haven't created any polls on the blockchain yet." 
              : (filter === 'all' ? "The community is quiet. Be the first to create a poll!" : `No ${filter} polls available at the moment.`)}
          </p>
          {!isMyPollsView && filter === 'all' && (
            <button className="btn-primary" onClick={onCreatePoll}>
              Create Your First Poll
            </button>
          )}
          {isMyPollsView && (
            <button className="btn-primary" onClick={onCreatePoll}>
              Create New Poll
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPolls.map(poll => (
            <div 
              key={poll.id} 
              className={`glass-card p-6 flex flex-col h-full cursor-pointer group ${!poll.isActive ? 'opacity-80' : ''}`} 
              onClick={() => onSelectPoll(poll)}
            >
              <div className="flex justify-between items-center mb-4">
                <span className={`status-badge ${poll.isActive ? 'status-active' : 'status-ended'}`}>
                  {poll.isActive ? '🟢 Active' : '🔴 Ended'}
                </span>
                <span className="text-slate-500 font-mono text-sm font-semibold bg-slate-900/50 px-2 py-1 rounded-md">#{poll.id}</span>
              </div>
              
              <h3 className="text-xl font-bold text-white mb-4 line-clamp-2 group-hover:text-blue-400 transition-colors">
                {poll.question}
              </h3>
              
              <div className="mt-auto space-y-3 pt-4 border-t border-slate-700/50">
                {!isMyPollsView && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Creator</span>
                    <span className="text-slate-200 font-mono">
                      {poll.creator.toLowerCase() === account.toLowerCase() ? 'You' : formatAddress(poll.creator)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400">Total Votes</span>
                  <span className="text-white font-semibold bg-blue-500/10 px-2 py-0.5 rounded text-blue-400">{poll.totalVotes}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400">Status</span>
                  <span className={`font-medium ${poll.isActive ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatTimeRemaining(poll.endTime, poll.isActive)}
                  </span>
                </div>
              </div>
              
              <div className="flex gap-2 mt-6">
                <button className={`flex-1 py-2.5 rounded-xl font-semibold transition-all ${poll.isActive ? 'bg-blue-600/20 text-blue-400 hover:bg-blue-600 hover:text-white border border-blue-500/30' : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700 border border-slate-600/50'}`}>
                  {poll.isActive ? (isMyPollsView ? '📊 Monitor' : '🗳️ Vote Now') : '📊 View Results'}
                </button>
                {isMyPollsView && poll.isActive && (
                  <button 
                    className="px-4 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 rounded-xl transition-all"
                    title="End Poll Early"
                    onClick={(e) => handleEndPoll(e, poll.id)}
                  >
                    ⏹️
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
