import React from "react";

function HeaderActions({ isConnected, account, formatAddress, connectWallet, disconnectWallet }) {
  return (
    <div className="flex items-center gap-3">
      {isConnected ? (
        <div className="flex items-center gap-3 bg-slate-800/60 p-1.5 pr-2 pl-4 rounded-2xl border border-slate-700/50 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse"></div>
            <span className="text-cyan-400 font-mono text-sm tracking-wider font-semibold">
              {formatAddress(account)}
            </span>
          </div>
          <button 
            className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-sm font-semibold rounded-xl border border-rose-500/20 transition-all active:scale-95"
            onClick={disconnectWallet}
          >
            Disconnect
          </button>
        </div>
      ) : (
        <button className="btn-primary" onClick={connectWallet}>
          🔐 Connect Wallet
        </button>
      )}
    </div>
  );
}

export default HeaderActions;
