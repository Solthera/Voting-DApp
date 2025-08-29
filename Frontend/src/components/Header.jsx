import React from "react";
import Navigation from "./Navigation";
import HeaderActions from "./HeaderAction";

function Header({ currentPage, handleNavigation, isConnected, account, formatAddress, connectWallet, disconnectWallet }) {
  return (
    <header className="app-header">
      <div className="header-content">
        <h1
          className="app-title"
          onClick={() => handleNavigation("dashboard")}
          title="Go to Dashboard">VoteMaster</h1>

        <Navigation currentPage={currentPage} handleNavigation={handleNavigation} />

        <HeaderActions
          isConnected={isConnected}
          account={account}
          formatAddress={formatAddress}
          connectWallet={connectWallet}
          disconnectWallet={disconnectWallet}
        />
      </div>
    </header>
  );
}

export default Header;
