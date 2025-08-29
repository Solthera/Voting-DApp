// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import {Script, console} from "forge-std/Script.sol";
import {VotingContract} from "../src/VotingContract.sol";

/**
 * @title Deployment Script for VotingContract
 * @dev Handles deployment to different networks with proper configuration
 * 
 * Usage:
 * Local:   forge script script/Deploy.s.sol --fork-url http://localhost:8545 --broadcast
 * Sepolia: forge script script/Deploy.s.sol --rpc-url $SEPOLIA_RPC_URL --broadcast --verify
 */
contract DeployScript is Script {
    
    // Deployment configuration
    struct DeploymentConfig {
        address deployer;
        uint256 deployerKey;
        string network;
        bool shouldVerify;
    }
    
    // Contract instance
    VotingContract public votingContract;
    
    // Deployment info for frontend
    struct DeploymentInfo {
        address contractAddress;
        string network;
        uint256 blockNumber;
        bytes32 transactionHash;
        uint256 gasUsed;
    }
    
    function setUp() public {}
    
    /**
     * @dev Main deployment function
     */
    function run() public {
        DeploymentConfig memory config = getDeploymentConfig();
        
        console.log("=== VotingContract Deployment ===");
        console.log("Network:", config.network);
        console.log("Deployer:", config.deployer);
        console.log("Block Number:", block.number);
        console.log("Timestamp:", block.timestamp);
        
        // Start broadcasting transactions
        vm.startBroadcast(config.deployerKey);
        
        // Record gas before deployment
        uint256 gasStart = gasleft();
        
        // Deploy the contract
        votingContract = new VotingContract();
        
        // Calculate gas used
        uint256 gasUsed = gasStart - gasleft();
        
        // Stop broadcasting
        vm.stopBroadcast();
        
        // Log deployment results
        logDeploymentSuccess(config, gasUsed);
        
        // Save deployment info for frontend
        saveDeploymentInfo(config, gasUsed);
        
        // Post-deployment validation
        validateDeployment();
        
        console.log("=== Deployment Complete ===");
    }
    
    /**
     * @dev Get deployment configuration based on current network
     */
    function getDeploymentConfig() internal view returns (DeploymentConfig memory config) {
        // Get deployer private key
        config.deployerKey = vm.envUint("PRIVATE_KEY");
        config.deployer = vm.addr(config.deployerKey);
        
        // Detect network
        if (block.chainid == 1) {
            config.network = "mainnet";
            config.shouldVerify = true;
        } else if (block.chainid == 11155111) {
            config.network = "sepolia";
            config.shouldVerify = true;
        } else if (block.chainid == 137) {
            config.network = "polygon";
            config.shouldVerify = true;
        } else if (block.chainid == 31337) {
            config.network = "anvil";
            config.shouldVerify = false;
        } else {
            config.network = "unknown";
            config.shouldVerify = false;
        }
        
        return config;
    }
    
    /**
     * @dev Log successful deployment details
     */
    function logDeploymentSuccess(DeploymentConfig memory config, uint256 gasUsed) internal view {
        console.log("Contract deployed successfully!");
        console.log("Contract Address:", address(votingContract));
        console.log("Gas Used:", gasUsed);
        console.log("Deployer Balance:", config.deployer.balance);
        
        // Network-specific logging
        if (keccak256(abi.encodePacked(config.network)) == keccak256(abi.encodePacked("sepolia"))) {
            console.log("Etherscan URL:");
            console.log("https://sepolia.etherscan.io/address/");
            console.log(address(votingContract));
        } else if (keccak256(abi.encodePacked(config.network)) == keccak256(abi.encodePacked("mainnet"))) {
            console.log("Etherscan URL:");
            console.log("https://etherscan.io/address/");
            console.log(address(votingContract));
        }
    }
    
    /**
     * @dev Save deployment information to file for frontend integration
     */
    function saveDeploymentInfo(DeploymentConfig memory config, uint256 gasUsed) internal {
        // Create deployment info struct
        DeploymentInfo memory info = DeploymentInfo({
            contractAddress: address(votingContract),
            network: config.network,
            blockNumber: block.number,
            transactionHash: bytes32(0), // Will be filled by actual deployment
            gasUsed: gasUsed
        });
        
        // Generate ABI and deployment info for frontend
        string memory deploymentJson = generateDeploymentJson(info);
        
        // Write to file (this would be done externally in real deployment)
        console.log("=== Deployment JSON for Frontend ===");
        console.log(deploymentJson);
    }
    
    /**
     * @dev Generate JSON with deployment info and ABI for frontend
     */
    function generateDeploymentJson(DeploymentInfo memory info) internal pure returns (string memory) {
        // This is a simplified version - in practice, you'd use JSON libraries
        return string(abi.encodePacked(
            '{\n',
            '  "contractAddress": "', addressToString(info.contractAddress), '",\n',
            '  "network": "', info.network, '",\n',
            '  "blockNumber": ', uint2str(info.blockNumber), ',\n',
            '  "gasUsed": ', uint2str(info.gasUsed), '\n',
            '}'
        ));
    }
    
    /**
     * @dev Validate deployment by calling contract functions
     */
    function validateDeployment() internal view {
        console.log("=== Post-Deployment Validation ===");
        
        // Test contract constants
        require(votingContract.MAX_OPTIONS() == 10, "MAX_OPTIONS not set correctly");
        require(votingContract.MIN_POLL_DURATION() == 1 hours, "MIN_POLL_DURATION not set correctly");
        require(votingContract.MAX_POLL_DURATION() == 365 days, "MAX_POLL_DURATION not set correctly");
        require(votingContract.pollCount() == 0, "Initial poll count should be 0");
        
        console.log("Contract constants validated");
        console.log("Initial state validated");
        console.log("All validations passed!");
    }
    
    /**
     * @dev Create a sample poll for testing (optional)
     * Call this separately after deployment if needed
     */
    function createSamplePoll() external {
        DeploymentConfig memory config = getDeploymentConfig();
        
        vm.startBroadcast(config.deployerKey);
        
        string[] memory options = new string[](3);
        options[0] = "Option A";
        options[1] = "Option B"; 
        options[2] = "Option C";
        
        uint pollId = votingContract.createPoll(
            "Which option do you prefer?",
            options,
            24 // 24 hours
        );
        
        vm.stopBroadcast();
        
        console.log("Sample poll created with ID:", pollId);
    }
    
    // ==============================================
    // UTILITY FUNCTIONS
    // ==============================================
    
    /**
     * @dev Convert address to string
     */
    function addressToString(address _addr) internal pure returns (string memory) {
        bytes32 value = bytes32(uint256(uint160(_addr)));
        bytes memory alphabet = "0123456789abcdef";
        bytes memory str = new bytes(42);
        str[0] = '0';
        str[1] = 'x';
        for (uint i = 0; i < 20; i++) {
            str[2+i*2] = alphabet[uint(uint8(value[i + 12] >> 4))];
            str[3+i*2] = alphabet[uint(uint8(value[i + 12] & 0x0f))];
        }
        return string(str);
    }
    
    /**
     * @dev Convert uint to string
     */
    function uint2str(uint _i) internal pure returns (string memory) {
        if (_i == 0) {
            return "0";
        }
        uint j = _i;
        uint len;
        while (j != 0) {
            len++;
            j /= 10;
        }
        bytes memory bstr = new bytes(len);
        uint k = len;
        while (_i != 0) {
            k = k-1;
            uint8 temp = (48 + uint8(_i - _i / 10 * 10));
            bytes1 b1 = bytes1(temp);
            bstr[k] = b1;
            _i /= 10;
        }
        return string(bstr);
    }
}