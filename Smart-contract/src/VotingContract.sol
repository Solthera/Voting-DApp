// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

/**
 * @title VotingContract
 * @dev Simple voting DApp with time-based polls
 * @author Your Name
 */
contract VotingContract {
    
    // ==============================================
    // STATE VARIABLES & STRUCTURES
    // ==============================================
    
    /**
     * @dev Poll structure - optimized for storage packing
     * Storage Layout:
     * - Slot 1: creator(20) + isActive(1) + endTime(11) = 32 bytes
     * - Slot 2+: question (dynamic)
     * - Slot N+: options array
     */
    struct Poll {
        address creator;          // 20 bytes - who created this poll
        bool isActive;            // 1 byte - emergency stop mechanism  
        uint88 endTime;           // 11 bytes - unix timestamp (enough until year 9,746,926,744)
        string question;          // Dynamic size - the poll question
        string[] options;         // Dynamic array - voting options
        mapping(address => bool) hasVoted;     // Track who voted
        mapping(uint => uint) votes;           // Option index => vote count
        uint totalVotes;          // Cache total votes (gas optimization)
    }
    
    // Poll storage
    mapping(uint => Poll) public polls;
    uint public pollCount;
    
    // Constants for gas optimization and limits
    uint public constant MAX_OPTIONS = 10;           // Prevent gas bombing
    uint public constant MIN_POLL_DURATION = 1 hours;   // Reasonable minimum
    uint public constant MAX_POLL_DURATION = 365 days;  // Reasonable maximum
    uint public constant MAX_QUESTION_LENGTH = 500;     // Prevent bloat
    uint public constant MAX_OPTION_LENGTH = 100;       // Prevent bloat
    
    // ==============================================
    // EVENTS - Optimized for frontend integration
    // ==============================================
    
    /**
     * @dev Emitted when a new poll is created
     * @param pollId The unique poll identifier  
     * @param creator Address of poll creator
     * @param question The poll question
     * @param optionCount Number of voting options
     * @param endTime When voting ends (unix timestamp)
     */
    event PollCreated(
        uint indexed pollId,
        address indexed creator, 
        string question,
        uint optionCount,
        uint endTime
    );
    
    /**
     * @dev Emitted when someone votes
     * @param pollId The poll being voted on
     * @param voter Address of the voter
     * @param optionIndex Which option was selected
     */
    event VoteCasted(
        uint indexed pollId,
        address indexed voter,
        uint indexed optionIndex
    );
    
    /**
     * @dev Emitted when poll is manually ended by creator
     * @param pollId The poll being ended
     * @param creator Address of poll creator
     */
    event PollEnded(
        uint indexed pollId,
        address indexed creator
    );
    
    // ==============================================
    // MODIFIERS - Access control & validation
    // ==============================================
    
    /**
     * @dev Ensures poll exists
     */
    modifier pollExists(uint _pollId) {
        require(_pollId < pollCount, "Poll does not exist");
        _;
    }
    
    /**
     * @dev Ensures poll is active and not expired
     */
    modifier pollActive(uint _pollId) {
        Poll storage poll = polls[_pollId];
        require(poll.isActive, "Poll is not active");
        require(block.timestamp < poll.endTime, "Poll has ended");
        _;
    }
    
    /**
     * @dev Ensures caller is the poll creator
     */
    modifier onlyCreator(uint _pollId) {
        require(polls[_pollId].creator == msg.sender, "Only creator can perform this action");
        _;
    }
    
    // ==============================================
    // MAIN FUNCTIONS
    // ==============================================
    
    /**
     * @dev Create a new poll
     * @param _question The poll question
     * @param _options Array of voting options  
     * @param _durationHours How long poll runs (in hours)
     * @return pollId The created poll's ID
     */
    function createPoll(
        string calldata _question,
        string[] calldata _options, 
        uint _durationHours
    ) external returns (uint pollId) {
        // Input validation
        require(bytes(_question).length > 0 && bytes(_question).length <= MAX_QUESTION_LENGTH, "Invalid question length");
        require(_options.length >= 2 && _options.length <= MAX_OPTIONS, "Must have 2-10 options");
        require(_durationHours >= MIN_POLL_DURATION / 1 hours && _durationHours <= MAX_POLL_DURATION / 1 hours, "Invalid duration");
        
        // Validate each option
        for (uint i = 0; i < _options.length; i++) {
            require(bytes(_options[i]).length > 0 && bytes(_options[i]).length <= MAX_OPTION_LENGTH, "Invalid option length");
        }
        
        // Create poll
        pollId = pollCount++;
        Poll storage newPoll = polls[pollId];
        
        newPoll.creator = msg.sender;
        newPoll.isActive = true;
        newPoll.endTime = uint88(block.timestamp + (_durationHours * 1 hours));
        newPoll.question = _question;
        
        // Copy options to storage
        for (uint i = 0; i < _options.length; i++) {
            newPoll.options.push(_options[i]);
        } 
        
        emit PollCreated(pollId, msg.sender, _question, _options.length, newPoll.endTime);
    }
    
    /**
     * @dev Cast a vote on a poll
     * @param _pollId The poll to vote on
     * @param _optionIndex Index of the chosen option
     */
    function vote(uint _pollId, uint _optionIndex) external pollExists(_pollId) pollActive(_pollId) {
        Poll storage poll = polls[_pollId];
        
        // Validation
        require(!poll.hasVoted[msg.sender], "Already voted on this poll");
        require(_optionIndex < poll.options.length, "Invalid option index");
        
        // Record vote
        poll.hasVoted[msg.sender] = true;
        poll.votes[_optionIndex]++;
        poll.totalVotes++;
        
        emit VoteCasted(_pollId, msg.sender, _optionIndex); 
    }
    
    /**
     * @dev Emergency function to end poll early (creator only)
     * @param _pollId The poll to end
     */
    function endPoll(uint _pollId) external pollExists(_pollId) onlyCreator(_pollId) {
        polls[_pollId].isActive = false;
        emit PollEnded(_pollId, msg.sender);
    }
    
    // ==============================================
    // VIEW FUNCTIONS - Gas optimized reads
    // ==============================================
    
    /**
     * @dev Get poll basic info
     * @param _pollId The poll ID
     * @return question Poll question
     * @return creator Poll creator address
     * @return endTime When poll ends
     * @return isActive Whether poll is active
     * @return totalVotes Total number of votes cast
     */
    function getPollInfo(uint _pollId) external view pollExists(_pollId)
        returns (
            string memory question,
            address creator, 
            uint endTime,
            bool isActive,
            uint totalVotes
        ) 
    {
        Poll storage poll = polls[_pollId];
        return (
            poll.question,
            poll.creator,
            poll.endTime, 
            poll.isActive,
            poll.totalVotes
        );
    }
    
    /**
     * @dev Get all options for a poll
     * @param _pollId The poll ID
     * @return options Array of option strings
     */
    function getPollOptions(uint _pollId) external view pollExists(_pollId) returns (string[] memory options) {
        return polls[_pollId].options;
    }
    
    /**
     * @dev Get vote results for a poll
     * @param _pollId The poll ID
     * @return voteCounts Array of vote counts per option
     */
    function getPollResults(uint _pollId) external view pollExists(_pollId) returns (uint[] memory voteCounts) {
        Poll storage poll = polls[_pollId];
        voteCounts = new uint[](poll.options.length);
        
        for (uint i = 0; i < poll.options.length; i++) {
            voteCounts[i] = poll.votes[i];
        }
    }
    
    /**
     * @dev Check if address has voted on specific poll
     * @param _pollId The poll ID
     * @param _voter Address to check
     * @return hasVoted Whether the address has voted
     */
    function hasAddressVoted(uint _pollId, address _voter) external view pollExists(_pollId) returns (bool hasVoted) {
        return polls[_pollId].hasVoted[_voter];
    }
    
    /**
     * @dev Get poll status (active, ended, etc)
     * @param _pollId The poll ID  
     * @return isActive Contract flag
     * @return hasEnded Time-based check
     * @return timeRemaining Seconds until poll ends (0 if ended)
     */
    function getPollStatus(uint _pollId) external view pollExists(_pollId) returns (bool isActive, bool hasEnded, uint timeRemaining) {
        Poll storage poll = polls[_pollId];
        hasEnded = block.timestamp >= poll.endTime;
        isActive = poll.isActive && !hasEnded;
        timeRemaining = hasEnded ? 0 : poll.endTime - block.timestamp;
    }
}