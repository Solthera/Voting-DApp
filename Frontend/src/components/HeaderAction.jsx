import React from "react";

function HeaderActions({ isConnected, account, formatAddress, connectWallet, disconnectWallet }) {
  return (
    <div className="header-actions">
      {isConnected ? (
        <>
          <span>{formatAddress(account)}</span>
          <button onClick={disconnectWallet}>Disconnect</button>
        </>
      ) : (
        <button onClick={connectWallet}>Connect Wallet</button>
      )}
    </div>
  );
}

export default HeaderActions;
