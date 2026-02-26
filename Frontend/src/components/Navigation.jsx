import React from "react";

function Navigation({ currentPage, handleNavigation }) {
  return (
    <nav className="flex gap-2 bg-slate-800/50 p-1.5 rounded-2xl border border-slate-700/50 backdrop-blur-md">
      <button
        className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
          currentPage === "dashboard"
            ? "bg-blue-600/20 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.1)] border border-blue-500/30"
            : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 border border-transparent"
        }`}
        onClick={() => handleNavigation("dashboard")}
      >
        📊 Dashboard
      </button>
      <button
        className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
          currentPage === "my-polls"
            ? "bg-blue-600/20 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.1)] border border-blue-500/30"
            : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 border border-transparent"
        }`}
        onClick={() => handleNavigation("my-polls")}
      >
        👤 My Polls
      </button>
      <button
        className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
          currentPage === "create-poll"
            ? "bg-blue-600/20 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.1)] border border-blue-500/30"
            : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 border border-transparent"
        }`}
        onClick={() => handleNavigation("create-poll")}
      >
        📝 Create Poll
      </button>
    </nav>
  );
}

export default Navigation;
