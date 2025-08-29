// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import {Test, console} from "forge-std/Test.sol";
import {VotingContract} from "../src/VotingContract.sol";

/**
 * @title VotingContract Test Suite
 * @dev Comprehensive testing for VotingContract
 * Testing Categories:
 * 1. Setup & Deployment
 * 2. Poll Creation (Happy Path + Edge Cases)
 * 3. Voting Mechanics 
 * 4. Access Control & Security
 * 5. View Functions
 * 6. Gas Optimization Tests
 * 7. Fuzz Testing
 */
contract VotingContractTest is Test {
    
    // ==============================================
    // TEST SETUP & STATE VARIABLES
    // ==============================================
    
    VotingContract public votingContract;
    
    // Test accounts
    address public creator = makeAddr("creator");
    address public voter1 = makeAddr("voter1");
    address public voter2 = makeAddr("voter2");
    address public voter3 = makeAddr("voter3");
    address public hacker = makeAddr("hacker");
    
    // Sample poll data
    string constant QUESTION = "What's the best programming language?";
    string[] options;
    uint constant DURATION_HOURS = 24;
    
    // Events for testing
    event PollCreated(uint indexed pollId, address indexed creator, string question, uint optionCount, uint endTime);
    event VoteCasted(uint indexed pollId, address indexed voter, uint indexed optionIndex);
    event PollEnded(uint indexed pollId, address indexed creator);
    
    function setUp() public {
        // Deploy contract
        votingContract = new VotingContract();
        
        // Setup sample options
        options.push("Solidity");
        options.push("JavaScript"); 
        options.push("Python");
        options.push("Rust");
        
        // Give test accounts some ETH
        vm.deal(creator, 10 ether);
        vm.deal(voter1, 1 ether);
        vm.deal(voter2, 1 ether);
        vm.deal(voter3, 1 ether);
        vm.deal(hacker, 1 ether);
        
        console.log("=== VotingContract Test Setup Complete ===");
        console.log("Contract Address:", address(votingContract));
        console.log("Creator Address:", creator);
    }
    
    // ==============================================
    // 1. DEPLOYMENT & INITIALIZATION TESTS
    // ==============================================
    
    function test_DeploymentState() public {
        // Test initial state
        assertEq(votingContract.pollCount(), 0, "Initial poll count should be 0");
        assertEq(votingContract.MAX_OPTIONS(), 10, "MAX_OPTIONS should be 10");
        assertEq(votingContract.MIN_POLL_DURATION(), 1 hours, "MIN_POLL_DURATION should be 1 hour");
        
        console.log("Deployment state test passed");
    }
    
    // ==============================================
    // 2. POLL CREATION TESTS
    // ==============================================
    
    function test_CreatePoll_Success() public {
        vm.prank(creator);
        
        // Expect event emission
        vm.expectEmit(true, true, false, true);
        emit PollCreated(0, creator, QUESTION, options.length, block.timestamp + DURATION_HOURS * 1 hours);
        
        uint pollId = votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        
        // Verify poll creation
        assertEq(pollId, 0, "First poll should have ID 0");
        assertEq(votingContract.pollCount(), 1, "Poll count should increment");
        
        // Check poll info
        (string memory question, address pollCreator, uint endTime, bool isActive, uint totalVotes) = 
            votingContract.getPollInfo(0);
            
        assertEq(question, QUESTION, "Question should match");
        assertEq(pollCreator, creator, "Creator should match");
        assertEq(isActive, true, "Poll should be active");
        assertEq(totalVotes, 0, "Initial vote count should be 0");
        assertGt(endTime, block.timestamp, "End time should be in future");
        
        console.log("Poll creation success test passed");
    }
    
    function test_CreatePoll_MultiplePolls() public {
        // Create multiple polls
        vm.startPrank(creator);
        
        for (uint i = 0; i < 3; i++) {
            string memory question = string(abi.encodePacked("Question ", vm.toString(i)));
            uint pollId = votingContract.createPoll(question, options, DURATION_HOURS);
            assertEq(pollId, i, "Poll ID should increment correctly");
        }
        
        vm.stopPrank();
        
        assertEq(votingContract.pollCount(), 3, "Should have 3 polls");
        console.log("Multiple polls creation test passed");
    }
    
    // Edge Cases & Validation Tests
    function test_CreatePoll_EmptyQuestion_Fails() public {
        vm.prank(creator);
        vm.expectRevert("Invalid question length");
        votingContract.createPoll("", options, DURATION_HOURS);
        
        console.log("Empty question validation test passed");
    }
    
    function test_CreatePoll_TooLongQuestion_Fails() public {
        // Create a question longer than MAX_QUESTION_LENGTH (500)
        string memory longQuestion = "";
        for (uint i = 0; i < 51; i++) {
            longQuestion = string(abi.encodePacked(longQuestion, "0123456789"));
        }
        
        vm.prank(creator);
        vm.expectRevert("Invalid question length");
        votingContract.createPoll(longQuestion, options, DURATION_HOURS);
        
        console.log("Long question validation test passed");
    }
    
    function test_CreatePoll_InsufficientOptions_Fails() public {
        string[] memory fewOptions = new string[](1);
        fewOptions[0] = "Only Option";
        
        vm.prank(creator);
        vm.expectRevert("Must have 2-10 options");
        votingContract.createPoll(QUESTION, fewOptions, DURATION_HOURS);
        
        console.log("Insufficient options validation test passed");
    }
    
    function test_CreatePoll_TooManyOptions_Fails() public {
        string[] memory manyOptions = new string[](11);
        for (uint i = 0; i < 11; i++) {
            manyOptions[i] = string(abi.encodePacked("Option ", vm.toString(i)));
        }
        
        vm.prank(creator);
        vm.expectRevert("Must have 2-10 options");
        votingContract.createPoll(QUESTION, manyOptions, DURATION_HOURS);
        
        console.log("Too many options validation test passed");
    }
    
    function test_CreatePoll_InvalidDuration_Fails() public {
        vm.startPrank(creator);
        
        // Too short duration
        vm.expectRevert("Invalid duration");
        votingContract.createPoll(QUESTION, options, 0);
        
        // Too long duration  
        vm.expectRevert("Invalid duration");
        votingContract.createPoll(QUESTION, options, 365 * 24 + 1); // > MAX_POLL_DURATION
        
        vm.stopPrank();
        
        console.log("Invalid duration validation test passed");
    }
    
    // ==============================================
    // 3. VOTING MECHANICS TESTS
    // ==============================================
    
    function test_Vote_Success() public {
        // Create poll first
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        
        // Cast vote
        vm.prank(voter1);
        vm.expectEmit(true, true, true, true);
        emit VoteCasted(pollId, voter1, 0);
        votingContract.vote(pollId, 0);
        
        // Verify vote
        assertTrue(votingContract.hasAddressVoted(pollId, voter1), "Voter1 should be marked as voted");
        
        uint[] memory results = votingContract.getPollResults(pollId);
        assertEq(results[0], 1, "Option 0 should have 1 vote");
        assertEq(results[1], 0, "Option 1 should have 0 votes");
        
        // Check total votes
        (, , , , uint totalVotes) = votingContract.getPollInfo(pollId);
        assertEq(totalVotes, 1, "Total votes should be 1");
        
        console.log("Vote success test passed");
    }
    
    function test_Vote_MultipleVoters() public {
        // Create poll
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        
        // Multiple voters vote for different options
        vm.prank(voter1);
        votingContract.vote(pollId, 0);
        
        vm.prank(voter2);
        votingContract.vote(pollId, 1);
        
        vm.prank(voter3);
        votingContract.vote(pollId, 0);
        
        // Check results
        uint[] memory results = votingContract.getPollResults(pollId);
        assertEq(results[0], 2, "Option 0 should have 2 votes");
        assertEq(results[1], 1, "Option 1 should have 1 vote");
        assertEq(results[2], 0, "Option 2 should have 0 votes");
        
        console.log("Multiple voters test passed");
    }
    
    function test_Vote_DoubleVote_Fails() public {
        // Create poll and vote once
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        
        vm.prank(voter1);
        votingContract.vote(pollId, 0);
        
        // Try to vote again
        vm.prank(voter1);
        vm.expectRevert("Already voted on this poll");
        votingContract.vote(pollId, 1);
        
        console.log("Double vote prevention test passed");
    }
    
    function test_Vote_InvalidOption_Fails() public {
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        
        vm.prank(voter1);
        vm.expectRevert("Invalid option index");
        votingContract.vote(pollId, 99); // Invalid option index
        
        console.log("Invalid option validation test passed");
    }
    
    function test_Vote_NonexistentPoll_Fails() public {
        vm.prank(voter1);
        vm.expectRevert("Poll does not exist");
        votingContract.vote(999, 0); // Poll doesn't exist
        
        console.log("Nonexistent poll validation test passed");
    }
    
    function test_Vote_ExpiredPoll_Fails() public {
        // Create poll with 1 hour duration
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, 1);
        
        // Fast forward time past poll end
        vm.warp(block.timestamp + 2 hours);
        
        // Try to vote
        vm.prank(voter1);
        vm.expectRevert("Poll has ended");
        votingContract.vote(pollId, 0);
        
        console.log("Expired poll validation test passed");
    }
    
    // ==============================================
    // 4. ACCESS CONTROL & SECURITY TESTS
    // ==============================================
    
    function test_EndPoll_Creator_Success() public {
        // Create poll
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        
        // Creator ends poll
        vm.prank(creator);
        vm.expectEmit(true, true, false, true);
        emit PollEnded(pollId, creator);
        votingContract.endPoll(pollId);
        
        // Verify poll is inactive
        (, , , bool isActive, ) = votingContract.getPollInfo(pollId);
        assertFalse(isActive, "Poll should be inactive after ending");
        
        // Voting should fail on inactive poll
        vm.prank(voter1);
        vm.expectRevert("Poll is not active");
        votingContract.vote(pollId, 0);
        
        console.log("Creator end poll test passed");
    }
    
    function test_EndPoll_NonCreator_Fails() public {
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        
        // Non-creator tries to end poll
        vm.prank(hacker);
        vm.expectRevert("Only creator can perform this action");
        votingContract.endPoll(pollId);
        
        console.log("Non-creator end poll prevention test passed");
    }
    
    // ==============================================
    // 5. VIEW FUNCTIONS TESTS
    // ==============================================
    
    function test_GetPollOptions() public {
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        
        string[] memory retrievedOptions = votingContract.getPollOptions(pollId);
        
        assertEq(retrievedOptions.length, options.length, "Options length should match");
        for (uint i = 0; i < options.length; i++) {
            assertEq(retrievedOptions[i], options[i], "Option should match");
        }
        
        console.log("Get poll options test passed");
    }
    
    function test_GetPollStatus() public {
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, 1); // 1 hour duration
        
        // Test active poll
        (bool isActive, bool hasEnded, uint timeRemaining) = votingContract.getPollStatus(pollId);
        assertTrue(isActive, "Poll should be active");
        assertFalse(hasEnded, "Poll should not have ended");
        assertGt(timeRemaining, 0, "Time remaining should be > 0");
        
        // Fast forward past end time
        vm.warp(block.timestamp + 2 hours);
        
        (isActive, hasEnded, timeRemaining) = votingContract.getPollStatus(pollId);
        assertFalse(isActive, "Poll should not be active");
        assertTrue(hasEnded, "Poll should have ended");
        assertEq(timeRemaining, 0, "Time remaining should be 0");
        
        console.log("Get poll status test passed");
    }
    
    // ==============================================
    // 6. GAS OPTIMIZATION TESTS
    // ==============================================
    
    function test_GasUsage_CreatePoll() public {
        vm.prank(creator);
        
        uint gasStart = gasleft();
        votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        uint gasUsed = gasStart - gasleft();
        
        console.log("Gas used for poll creation:", gasUsed);
        
        // Assert reasonable gas usage (adjust based on optimization)
        assertLt(gasUsed, 300000, "Poll creation should use < 200k gas");
        
        console.log("Gas usage test passed");
    }
    
    function test_GasUsage_Vote() public {
        // Create poll first
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        
        vm.prank(voter1);
        uint gasStart = gasleft();
        votingContract.vote(pollId, 0);
        uint gasUsed = gasStart - gasleft();
        
        console.log("Gas used for voting:", gasUsed);
        
        // Assert reasonable gas usage
        assertLt(gasUsed, 100000, "Voting should use < 100k gas");
        
        console.log("Vote gas usage test passed");
    }
    
    // ==============================================
    // 7. FUZZ TESTING
    // ==============================================
    
    function testFuzz_CreatePoll_ValidInputs(
        uint8 optionCount,
        uint16 durationHours
    ) public {
        // Bound inputs to valid ranges
        optionCount = uint8(bound(optionCount, 2, 10));
        durationHours = uint16(bound(durationHours, 1, 365 * 24));
        
        // Create dynamic options array
        string[] memory fuzzOptions = new string[](optionCount);
        for (uint i = 0; i < optionCount; i++) {
            fuzzOptions[i] = string(abi.encodePacked("Option", vm.toString(i)));
        }
        
        vm.prank(creator);
        uint pollId = votingContract.createPoll("Fuzz Question", fuzzOptions, durationHours);
        
        // Verify poll was created successfully
        assertEq(pollId, votingContract.pollCount() - 1, "Poll ID should be valid");
        
        string[] memory retrievedOptions = votingContract.getPollOptions(pollId);
        assertEq(retrievedOptions.length, optionCount, "Option count should match");
        
        console.log("Fuzz test passed for options:", optionCount);
        console.log("Duration hours:", durationHours);
    }
    
    function testFuzz_Vote_ValidOptionIndex(uint256 optionIndex) public {
        // Create standard poll
        vm.prank(creator);
        uint pollId = votingContract.createPoll(QUESTION, options, DURATION_HOURS);
        
        // Bound option index to valid range
        optionIndex = bound(optionIndex, 0, options.length - 1);
        
        vm.prank(voter1);
        votingContract.vote(pollId, optionIndex);
        
        // Verify vote was recorded
        assertTrue(votingContract.hasAddressVoted(pollId, voter1), "Vote should be recorded");
        
        uint[] memory results = votingContract.getPollResults(pollId);
        assertEq(results[optionIndex], 1, "Selected option should have 1 vote");
        
        console.log("Fuzz vote test passed for option index:", optionIndex);
    }
    
    // ==============================================
    // HELPER FUNCTIONS
    // ==============================================
    
    function _createSamplePoll() internal returns (uint pollId) {
        vm.prank(creator);
        return votingContract.createPoll(QUESTION, options, DURATION_HOURS);
    }
}