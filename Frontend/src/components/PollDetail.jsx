import React, { useState, useEffect } from "react";
import { useWeb3 } from "../hooks/useWeb3";
import "../style/PollDetail.css";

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

      // Ambil info dari contract
      const pollInfo = await contract.getPollInfo(poll.id);
      const pollOptions = await contract.getPollOptions(poll.id);
      const pollResults = await contract.getPollResults(poll.id);

      // Hitung total votes
      const totalVotes = pollResults.reduce(
        (sum, votes) => sum + Number(votes),
        0
      );

      // Format options
      const options = pollOptions.map((optionText, index) => ({
        text: optionText,
        votes: Number(pollResults[index]),
        index,
      }));

      const currentTime = Math.floor(Date.now() / 1000);
      const endTime = Number(pollInfo[2]);

      setPollData({
        id: poll.id,
        question: pollInfo[0], // question
        creator: pollInfo[1], // creator
        endTime,
        totalVotes,
        options,
        isActive: currentTime < endTime, // ✅ dihitung manual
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
    if (selectedOption === null) {
      alert("Please select an option to vote");
      return;
    }

    setIsVoting(true);

    try {
      const tx = await contract.vote(poll.id, selectedOption);
      console.log("Vote transaction sent:", tx.hash);

      await tx.wait();
      console.log("Vote confirmed");

      await fetchPollDetails();
      await checkUserVote();

      alert("🎉 Vote submitted successfully!");
    } catch (error) {
      console.error("Error voting:", error);

      let errorMessage = "Failed to submit vote. ";
      if (error.code === 4001) {
        errorMessage += "Transaction was rejected by user.";
      } else if (error.message.includes("already voted")) {
        errorMessage += "You have already voted on this poll.";
      } else if (error.message.includes("Poll has ended")) {
        errorMessage += "This poll has already ended.";
      } else if (error.message.includes("insufficient funds")) {
        errorMessage += "Insufficient funds for gas fees.";
      } else {
        errorMessage += "Please try again.";
      }

      alert(errorMessage);
    } finally {
      setIsVoting(false);
    }
  };

  const formatAddress = (address) =>
    `${address.slice(0, 6)}...${address.slice(-4)}`;

  const formatTimeRemaining = (endTime) => {
    const now = Math.floor(Date.now() / 1000);
    const remaining = endTime - now;

    if (remaining <= 0) return "Poll has ended";

    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);

    if (days > 0) return `${days}d ${hours}h remaining`;
    if (hours > 0) return `${hours}h ${minutes}m remaining`;
    return `${minutes}m remaining`;
  };

  const getPercentage = (votes, total) =>
    total === 0 ? 0 : ((votes / total) * 100).toFixed(1);

  const getWinningOption = () => {
    if (!pollData || pollData.options.length === 0) return null;

    const maxVotes = Math.max(...pollData.options.map((o) => o.votes));

    // Ambil semua option dengan votes == maxVotes
    const winners = pollData.options.filter((o) => o.votes === maxVotes);

    if (winners.length > 1) {
      return { tie: true, winners };
    }

    return { tie: false, winner: winners[0] };
  };

  if (!isConnected) {
    return (
      <div className="poll-detail">
        <div className="connect-prompt">
          <h2>🔐 Connect Wallet Required</h2>
          <p>Please connect your wallet to view poll details.</p>
          <button onClick={onBack} className="back-btn">
            ← Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="poll-detail">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading poll details...</p>
        </div>
      </div>
    );
  }

  if (!pollData) {
    return (
      <div className="poll-detail">
        <div className="error-container">
          <h2>❌ Poll Not Found</h2>
          <p>The requested poll could not be loaded.</p>
          <button onClick={onBack} className="back-btn">
            ← Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const winningOption = getWinningOption();

  return (
    <div className="poll-detail">
      <div className="poll-detail-container">
        {/* Header */}
        <div className="poll-header">
          <button onClick={onBack} className="back-btn">
            ← Back to Dashboard
          </button>

          <div className="poll-status">
            <span
              className={`status-badge ${
                pollData.isActive ? "active" : "ended"
              }`}
            >
              {pollData.isActive ? "🟢 Active" : "🔴 Ended"}
            </span>
            <span className="poll-id">Poll #{pollData.id}</span>
          </div>
        </div>

        {/* Poll Info */}
        <div className="poll-info">
          <h1 className="poll-question">{pollData.question}</h1>

          <div className="poll-meta">
            <div className="meta-grid">
              <div className="meta-item">
                <span className="meta-label">Created by:</span>
                <span className="meta-value">
                  {pollData.creator.toLowerCase() === account.toLowerCase()
                    ? "You"
                    : formatAddress(pollData.creator)}
                </span>
              </div>

              <div className="meta-item">
                <span className="meta-label">Total votes:</span>
                <span className="meta-value">{pollData.totalVotes}</span>
              </div>

              <div className="meta-item">
                <span className="meta-label">Status:</span>
                <span
                  className={`meta-value ${
                    pollData.isActive ? "active-text" : "ended-text"
                  }`}
                >
                  {formatTimeRemaining(pollData.endTime)}
                </span>
              </div>

              <div className="meta-item">
                <span className="meta-label">End time:</span>
                <span className="meta-value">
                  {new Date(pollData.endTime * 1000).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Voting Section */}
        {pollData.isActive && !hasVoted && (
          <div className="voting-section">
            <h3>🗳️ Cast Your Vote</h3>
            <div className="voting-options">
              {pollData.options.map((option, index) => (
                <label key={index} className="voting-option">
                  <input
                    type="radio"
                    name="vote"
                    value={index}
                    checked={selectedOption === index}
                    onChange={() => setSelectedOption(index)}
                  />
                  <span className="option-text">{option.text}</span>
                </label>
              ))}
            </div>

            <button
              className="vote-btn"
              onClick={handleVote}
              disabled={selectedOption === null || isVoting}
            >
              {isVoting ? (
                <>
                  <div className="loading-spinner-small"></div>
                  Submitting Vote...
                </>
              ) : (
                "Submit Vote"
              )}
            </button>
          </div>
        )}

        {/* User Vote Status */}
        {hasVoted && (
          <div className="vote-status">
            <div className="vote-status-card">
              <span className="vote-icon">✅</span>
              <div className="vote-status-text">
                <h4>You have voted!</h4>
                <p>Thank you for participating in this poll.</p>
              </div>
            </div>
          </div>
        )}

        {/* Poll Ended */}
        {!pollData.isActive && (
          <div className="poll-ended">
            <div className="poll-ended-card">
              <span className="ended-icon">🏁</span>
              <div className="ended-text">
                <h4>Poll has ended</h4>
                <p>Voting is now closed. View the final results below.</p>
              </div>
            </div>
          </div>
        )}

        {/* Results Section */}
        <div className="results-section">
          <div className="results-header">
            <h3>📊 Results</h3>
            {!pollData.isActive && winningOption && (
              <div className="winner-badge">
                {winningOption.tie
                  ? `🤝 Tie between: ${winningOption.winners
                      .map((w) => w.text)
                      .join(" & ")}`
                  : `🏆 Winner: ${winningOption.winner.text}`}
              </div>
            )}
          </div>

          <div className="results-container">
            {pollData.options.map((option, index) => {
              const percentage = getPercentage(
                option.votes,
                pollData.totalVotes
              );
              const isWinner =
                !pollData.isActive &&
                winningOption &&
                option.index === winningOption.index;

              return (
                <div
                  key={index}
                  className={`result-item ${isWinner ? "winner" : ""}`}
                >
                  <div className="result-header">
                    <div className="option-info">
                      <span className="option-text">{option.text}</span>
                      {isWinner && (
                        <span className="winner-label">🏆 Winner</span>
                      )}
                    </div>
                    <div className="vote-stats">
                      <span className="vote-count">{option.votes} votes</span>
                      <span className="percentage">{percentage}%</span>
                    </div>
                  </div>

                  <div className="progress-bar">
                    <div
                      className={`progress-fill ${
                        isWinner ? "winner-fill" : ""
                      }`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>

          {pollData.totalVotes === 0 && (
            <div className="no-votes">
              <span className="no-votes-icon">📭</span>
              <p>No votes cast yet</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="poll-actions">
          <button onClick={fetchPollDetails} className="refresh-btn">
            🔄 Refresh Data
          </button>
          <button
            onClick={() => {
              const url = window.location.href;
              navigator.clipboard.writeText(url);
              alert("Poll URL copied to clipboard!");
            }}
            className="share-btn"
          >
            📋 Share Poll
          </button>
        </div>
      </div>
    </div>
  );
};

export default PollDetail;
