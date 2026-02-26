import React from "react";
import Navigation from "./Navigation";
import HeaderActions from "./HeaderAction";

function Header({ currentPage, handleNavigation, isConnected, account, formatAddress, connectWallet, disconnectWallet }) {
  return (
    <header className="glass-panel sticky top-0 z-50 py-4">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center flex-wrap gap-4">
        <h1
          className="text-2xl font-bold gradient-text cursor-pointer hover:scale-105 transition-transform tracking-wider uppercase"
          onClick={() => handleNavigation("dashboard")}
          title="Go to Dashboard">
          VoteMaster
        </h1>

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
