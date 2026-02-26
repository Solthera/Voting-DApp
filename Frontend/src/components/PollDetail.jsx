import React, { useState, useEffect } from "react";
import { useWeb3 } from "../hooks/useWeb3";

const PollDetail = ({ poll, onBack }) => {
  const { contract, account, isConnected } = useWeb3();
  const [pollData, setPollData] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isVoting, setIsVoting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (poll && contract && isConnected) {
      fetchPollDetails();
      checkUserVote();
    }
  }, [poll, contract, isConnected]);

  const fetchPollDetails = async () => {
    try {
      setLoading(true);
      const pollInfo = await contract.getPollInfo(poll.id);
      const pollOptions = await contract.getPollOptions(poll.id);
      const pollResults = await contract.getPollResults(poll.id);

      const totalVotes = pollResults.reduce((sum, votes) => sum + Number(votes), 0);
      const options = pollOptions.map((optionText, index) => ({
        text: optionText,
        votes: Number(pollResults[index]),
        index,
      }));

      const currentTime = Math.floor(Date.now() / 1000);
      const endTime = Number(pollInfo[2]);

      setPollData({
        id: poll.id,
        question: pollInfo[0],
        creator: pollInfo[1],
        endTime,
        totalVotes,
        options,
        isActive: currentTime < endTime && pollInfo[3],
      });
    } catch (error) {
      console.error("Error fetching poll details:", error);
    } finally {
      setLoading(false);
    }
  };

  const checkUserVote = async () => {
    try {
      const voted = await contract.hasAddressVoted(poll.id, account);
      setHasVoted(voted);
    } catch (error) {
      console.error("Error checking user vote:", error);
    }
  };

  const handleVote = async () => {
    if (selectedOption === null) return;
    setIsVoting(true);
    try {
      const tx = await contract.vote(poll.id, selectedOption);
      await tx.wait();
      await fetchPollDetails();
      await checkUserVote();
    } catch (error) {
      console.error("Error voting:", error);
      let errorMessage = "Failed to submit vote. ";
      if (error.code === 4001) errorMessage += "Transaction was rejected.";
      else if (error.message.includes("already voted")) errorMessage += "You have already voted.";
      else if (error.message.includes("Poll has ended")) errorMessage += "Poll ended.";
      else errorMessage += "Please try again.";
      alert(errorMessage);
    } finally {
      setIsVoting(false);
    }
  };

  const formatAddress = (address) => `${address.slice(0, 6)}...${address.slice(-4)}`;

  const formatTimeRemaining = (endTime) => {
    const remaining = endTime - Math.floor(Date.now() / 1000);
    if (remaining <= 0) return "Ended";
    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const getPercentage = (votes, total) => total === 0 ? 0 : ((votes / total) * 100).toFixed(1);

  const getWinningOption = () => {
    if (!pollData || pollData.options.length === 0) return null;
    const maxVotes = Math.max(...pollData.options.map((o) => o.votes));
    if (maxVotes === 0) return null;
    const winners = pollData.options.filter((o) => o.votes === maxVotes);
    return winners.length > 1 ? { tie: true, winners } : { tie: false, winner: winners[0] };
  };

  if (!isConnected) return null;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-4">
        <div className="spinner w-12 h-12"></div>
        <p className="text-slate-400 font-medium">Loading poll details...</p>
      </div>
    );
  }

  if (!pollData) return (
    <div className="text-center py-20">
      <h2 className="text-2xl font-bold text-white mb-4">Poll Not Found</h2>
      <button onClick={onBack} className="btn-secondary mx-auto">← Back to Dashboard</button>
    </div>
  );

  const winningOption = getWinningOption();

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <button onClick={onBack} className="mb-6 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-medium">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        Back to Dashboard
      </button>

      <div className="glass-card p-6 sm:p-10 mb-8">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <span className={`status-badge text-sm px-4 py-1.5 ${pollData.isActive ? "status-active" : "status-ended"}`}>
            {pollData.isActive ? "🟢 Active Poll" : "🔴 Poll Ended"}
          </span>
          <span className="bg-slate-900/50 text-slate-400 font-mono px-3 py-1.5 rounded-lg border border-slate-700/50">
            ID: #{pollData.id}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold text-white mb-8 leading-tight">{pollData.question}</h1>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-900/40 rounded-2xl p-6 border border-slate-700/50">
          <div>
            <p className="text-sm text-slate-500 mb-1">Creator</p>
            <p className="font-mono text-slate-300 font-medium">
              {pollData.creator.toLowerCase() === account.toLowerCase() ? "You" : formatAddress(pollData.creator)}
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-500 mb-1">Total Votes</p>
            <p className="text-blue-400 font-bold text-lg">{pollData.totalVotes}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500 mb-1">Status</p>
            <p className={`font-medium ${pollData.isActive ? "text-emerald-400" : "text-rose-400"}`}>
              {formatTimeRemaining(pollData.endTime)}
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-500 mb-1">End Date</p>
            <p className="text-slate-300 font-medium text-sm">
              {new Date(pollData.endTime * 1000).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Col: Voting / Options */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-card p-6 sm:p-8">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              {pollData.isActive && !hasVoted ? "🗳️ Cast Your Vote" : "📊 Poll Options"}
            </h3>

            <div className="space-y-4">
              {pollData.options.map((option, index) => {
                const percentage = getPercentage(option.votes, pollData.totalVotes);
                const isWinner = !pollData.isActive && winningOption && (winningOption.tie ? winningOption.winners.some(w => w.index === index) : winningOption.winner.index === index);

                return (
                  <label 
                    key={index} 
                    className={`block relative overflow-hidden rounded-xl border transition-all ${
                      pollData.isActive && !hasVoted
                        ? selectedOption === index 
                          ? "border-blue-500 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.15)]" 
                          : "border-slate-700/50 bg-slate-800/50 hover:border-slate-500 hover:bg-slate-700/50 cursor-pointer"
                        : isWinner 
                          ? "border-amber-500/50 bg-amber-500/5" 
                          : "border-slate-700/30 bg-slate-900/30"
                    }`}
                    onClick={() => pollData.isActive && !hasVoted && setSelectedOption(index)}
                  >
                    {/* Progress Bar Background */}
                    {(hasVoted || !pollData.isActive) && (
                      <div 
                        className={`absolute top-0 left-0 h-full transition-all duration-1000 ease-out ${isWinner ? 'bg-amber-500/10' : 'bg-blue-500/10'}`} 
                        style={{ width: `${percentage}%` }}
                      ></div>
                    )}

                    <div className="relative z-10 p-4 sm:p-5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 flex-1">
                        {pollData.isActive && !hasVoted && (
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${selectedOption === index ? 'border-blue-500' : 'border-slate-500'}`}>
                            {selectedOption === index && <div className="w-2.5 h-2.5 bg-blue-500 rounded-full"></div>}
                          </div>
                        )}
                        <span className={`font-medium sm:text-lg ${pollData.isActive && !hasVoted ? (selectedOption === index ? 'text-white' : 'text-slate-300') : 'text-slate-200'}`}>
                          {option.text}
                        </span>
                        {isWinner && <span className="text-amber-400 text-sm font-bold bg-amber-500/10 px-2 py-0.5 rounded ml-auto">🏆 Winner</span>}
                      </div>

                      {(hasVoted || !pollData.isActive) && (
                        <div className="text-right shrink-0">
                          <p className="text-white font-bold">{percentage}%</p>
                          <p className="text-xs text-slate-500">{option.votes} votes</p>
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            {pollData.isActive && !hasVoted && (
              <button
                className="btn-primary w-full mt-8 py-4 text-lg"
                onClick={handleVote}
                disabled={selectedOption === null || isVoting}
              >
                {isVoting ? <><div className="spinner"></div> Submitting to Blockchain...</> : "Submit Vote"}
              </button>
            )}
          </div>
        </div>

        {/* Right Col: Status / Actions */}
        <div className="lg:col-span-5 space-y-6">
          {hasVoted && (
            <div className="glass-card p-6 border-emerald-500/20 bg-emerald-500/5">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-xl shrink-0">✅</div>
                <div>
                  <h4 className="text-emerald-400 font-bold text-lg mb-1">Vote Recorded</h4>
                  <p className="text-slate-400 text-sm">Your vote has been successfully recorded on the blockchain. Thank you for participating!</p>
                </div>
              </div>
            </div>
          )}

          {!pollData.isActive && (
            <div className="glass-card p-6 border-rose-500/20 bg-rose-500/5">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-rose-500/20 flex items-center justify-center text-xl shrink-0">🏁</div>
                <div>
                  <h4 className="text-rose-400 font-bold text-lg mb-1">Poll Concluded</h4>
                  <p className="text-slate-400 text-sm">This poll has ended and no further votes can be cast. Final results are shown.</p>
                </div>
              </div>
            </div>
          )}

          <div className="glass-card p-6">
            <h3 className="text-lg font-bold text-white mb-4">Actions</h3>
            <div className="space-y-3">
              <button onClick={fetchPollDetails} className="w-full btn-secondary justify-start">
                🔄 Refresh Results
              </button>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  alert("Link copied!");
                }}
                className="w-full btn-secondary justify-start"
              >
                🔗 Share Poll Link
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PollDetail;
