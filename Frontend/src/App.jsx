import React, { useState } from "react";
import { Web3Provider, useWeb3 } from "./hooks/useWeb3";
import Dashboard from "./components/Dashboard";
import CreatePoll from "./components/CreatePoll";
import PollDetail from "./components/PollDetail";
import Header from "./components/Header";
import Footer from "./components/Footer";
import "./App.css";

function AppContent() {
  const [currentPage, setCurrentPage] = useState("dashboard");
  const [selectedPoll, setSelectedPoll] = useState(null);

  const {
    connectWallet,
    disconnectWallet,
    isConnected,
    account,
    formatAddress,
  } = useWeb3();

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return (
          <Dashboard
            onSelectPoll={(poll) => {
              setSelectedPoll(poll);
              setCurrentPage("poll-detail");
            }}
            onCreatePoll={() => setCurrentPage("create-poll")}
          />
        );
      case "create-poll":
        return (
          <CreatePoll
            onSuccess={() => setCurrentPage("dashboard")}
            onCancel={() => setCurrentPage("dashboard")}
          />
        );
      case "poll-detail":
        return (
          <PollDetail
            poll={selectedPoll}
            onBack={() => setCurrentPage("dashboard")}
            onEdit={() => console.log("Edit poll feature coming soon")}
          />
        );
      default:
        return (
          <Dashboard
            onSelectPoll={(poll) => {
              setSelectedPoll(poll);
              setCurrentPage("poll-detail");
            }}
            onCreatePoll={() => setCurrentPage("create-poll")}
          />
        );
    }
  };

  const handleNavigation = (page) => {
    setCurrentPage(page);
    if (page === "dashboard") setSelectedPoll(null);
  };

  return (
    <div className="app">
      <Header
        currentPage={currentPage}
        handleNavigation={handleNavigation}
        isConnected={isConnected}
        account={account}
        formatAddress={formatAddress}
        connectWallet={connectWallet}
        disconnectWallet={disconnectWallet}
      />

      <main className="main-content">
        <div className="page-container">{renderPage()}</div>
      </main>

      {/* <Footer /> */}
    </div>
  );
}

function App() {
  return (
    <Web3Provider>
      <AppContent />
    </Web3Provider>
  );
}

export default App;
