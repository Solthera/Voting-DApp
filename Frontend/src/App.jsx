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
            onBack={() => setCurrentPage(selectedPoll?.isMyPoll ? "my-polls" : "dashboard")}
          />
        );
      case "my-polls":
        return (
          <Dashboard
            isMyPollsView={true}
            onSelectPoll={(poll) => {
              setSelectedPoll({ ...poll, isMyPoll: true });
              setCurrentPage("poll-detail");
            }}
            onCreatePoll={() => setCurrentPage("create-poll")}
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
    <div className="min-h-screen flex flex-col relative overflow-hidden bg-slate-900">
      {/* Decorative background gradients */}
      <div className="absolute top-0 -left-40 w-96 h-96 bg-blue-500/20 rounded-full mix-blend-screen filter blur-[100px] opacity-50 pointer-events-none"></div>
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-cyan-500/10 rounded-full mix-blend-screen filter blur-[120px] opacity-40 pointer-events-none"></div>
      
      <Header
        currentPage={currentPage}
        handleNavigation={handleNavigation}
        isConnected={isConnected}
        account={account}
        formatAddress={formatAddress}
        connectWallet={connectWallet}
        disconnectWallet={disconnectWallet}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 z-10">
        <div className="w-full">{renderPage()}</div>
      </main>

      <Footer />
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
