import { useState, useEffect, createContext, useContext } from "react";
import { BrowserProvider, Contract, formatEther } from "ethers";
import { CONTRACT_CONFIG, CONTRACT_ABI } from "../utils/contractConfig";

// Web3 Context
const Web3Context = createContext();

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error("useWeb3 must be used within a Web3Provider");
  }
  return context;
};

export const Web3Provider = ({ children }) => {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [network, setNetwork] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [balance, setBalance] = useState(null);

  // Ambil provider MetaMask
  function getMetaMaskProvider() {
    if (window.ethereum?.isMetaMask) return window.ethereum;
    if (window.ethereum?.providers) {
      return window.ethereum.providers.find((p) => p.isMetaMask);
    }
    throw new Error("MetaMask not found");
  }

  // Inisialisasi koneksi (tanpa popup)
  const initConnection = async (injectedProvider, accounts) => {
    const web3Provider = new BrowserProvider(injectedProvider);
    const web3Signer = await web3Provider.getSigner();
    const userAccount = accounts[0];

    const networkInfo = await web3Provider.getNetwork();
    const supportedNetworks = Object.values(CONTRACT_CONFIG.networks);
    const currentNetwork = supportedNetworks.find(
      (n) => BigInt(n.chainId) === networkInfo.chainId
    );

    if (!currentNetwork) {
      throw new Error(
        `Unsupported network. Please switch to one of: ${supportedNetworks
          .map((n) => n.name)
          .join(", ")}`
      );
    }

    const contractInstance = new Contract(
      CONTRACT_CONFIG.address,
      CONTRACT_ABI,
      web3Signer
    );

    const userBalance = await web3Provider.getBalance(userAccount);

    setAccount(userAccount);
    setProvider(web3Provider);
    setSigner(web3Signer);
    setContract(contractInstance);
    setNetwork(currentNetwork);
    setBalance(formatEther(userBalance));
    setIsConnected(true);

    localStorage.setItem("wallet_connected", "true");
  };

  // Connect Wallet (popup)
  const connectWallet = async () => {
    try {
      const injectedProvider = getMetaMaskProvider();
      
      // Request permissions first to force the wallet selection popup
      await injectedProvider.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });

      const accounts = await injectedProvider.request({
        method: "eth_requestAccounts",
      });
      if (accounts.length > 0) {
        await initConnection(injectedProvider, accounts);
      }
    } catch (err) {
      console.error("Wallet connection failed:", err);
      setError(err.message);
    }
  };

  // Disconnect
  const disconnectWallet = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setContract(null);
    setNetwork(null);
    setBalance(null);
    setIsConnected(false);
    setError(null);
    localStorage.removeItem("wallet_connected");
  };

  // Switch network
  const switchNetwork = async (targetChainId) => {
    try {
      setLoading(true);
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${targetChainId.toString(16)}` }],
      });
    } catch (error) {
      if (error.code === 4902) {
        const networkConfig = Object.values(CONTRACT_CONFIG.networks).find(
          (n) => n.chainId === targetChainId
        );
        if (networkConfig) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: `0x${targetChainId.toString(16)}`,
                chainName: networkConfig.name,
                rpcUrls: [networkConfig.rpcUrl],
                blockExplorerUrls: networkConfig.blockExplorerUrl
                  ? [networkConfig.blockExplorerUrl]
                  : [],
                nativeCurrency: {
                  name: "ETH",
                  symbol: "ETH",
                  decimals: 18,
                },
              },
            ],
          });
        }
      } else {
        throw error;
      }
    } finally {
      setLoading(false);
    }
  };

  // Get balance
  const getBalance = async (address = account) => {
    if (!provider || !address) return null;
    try {
      const balance = await provider.getBalance(address);
      const formattedBalance = formatEther(balance);
      if (address === account) {
        setBalance(formattedBalance);
      }
      return formattedBalance;
    } catch (error) {
      console.error("Failed to get balance:", error);
      return null;
    }
  };

  // Auto-connect on mount (tanpa popup)
  useEffect(() => {
    const autoConnect = async () => {
      try {
        const wasConnected = localStorage.getItem("wallet_connected");
        if (wasConnected === "true" && window.ethereum) {
          const injectedProvider = getMetaMaskProvider();
          const accounts = await injectedProvider.request({
            method: "eth_accounts",
          });

          if (accounts && accounts.length > 0) {
            await initConnection(injectedProvider, accounts);
          } else {
            localStorage.removeItem("wallet_connected");
          }
        }
      } catch (error) {
        console.log("Auto-connect skipped:", error.message);
        localStorage.removeItem("wallet_connected");
      }
    };

    autoConnect();
  }, []);

  // Listen for account/chain changes
  useEffect(() => {
    if (window.ethereum) {
      const injectedProvider = getMetaMaskProvider();

      const handleAccountsChanged = async (accounts) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else {
          await initConnection(injectedProvider, accounts);
        }
      };

      const handleChainChanged = async () => {
        const accounts = await injectedProvider.request({
          method: "eth_accounts",
        });
        if (accounts.length > 0) {
          await initConnection(injectedProvider, accounts);
        }
      };

      injectedProvider.on("accountsChanged", handleAccountsChanged);
      injectedProvider.on("chainChanged", handleChainChanged);

      return () => {
        if (injectedProvider.removeListener) {
          injectedProvider.removeListener("accountsChanged", handleAccountsChanged);
          injectedProvider.removeListener("chainChanged", handleChainChanged);
        }
      };
    }
  }, []);

  // Helpers
  const formatAddress = (address) =>
    address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";

  const formatTxHash = (hash) =>
    hash ? `${hash.slice(0, 10)}...${hash.slice(-8)}` : "";

  const getBlockExplorerUrl = (hash, type = "tx") =>
    network?.blockExplorerUrl
      ? `${network.blockExplorerUrl}/${type}/${hash}`
      : null;

  const isCorrectNetwork = () => {
    if (!network) return false;
    return Object.values(CONTRACT_CONFIG.networks).some(
      (n) => n.chainId === network.chainId
    );
  };

  const value = {
    account,
    provider,
    signer,
    contract,
    network,
    balance,
    loading,
    error,
    isConnected,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    getBalance,
    formatAddress,
    formatTxHash,
    getBlockExplorerUrl,
    isCorrectNetwork,
    contractAddress: CONTRACT_CONFIG.address,
    supportedNetworks: CONTRACT_CONFIG.networks,
  };

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
};
