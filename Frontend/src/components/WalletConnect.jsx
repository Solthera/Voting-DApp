import React, { useState } from "react";
import { ethers } from "ethers";

export default function WalletConnect({ onConnected }) {
  const [account, setAccount] = useState(null);

  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert("MetaMask not found. Please install it.");
        return;
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      console.log("Connect")

      setAccount(accounts[0]);

      if (onConnected) {
        const signer = await provider.getSigner();
        onConnected(accounts[0], signer, provider);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to connect wallet");
    }
  };

  return (
    <div className="p-4 border rounded-xl shadow-md flex flex-col items-center gap-3">
      {account ? (
        <p className="text-green-600 font-medium">
          Connected: {account.slice(0, 6)}...{account.slice(-4)}
        </p>
      ) : (
        <button
          onClick={connectWallet}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
        >
          Connect Wallet
        </button>
      )}
    </div>
  );
}
