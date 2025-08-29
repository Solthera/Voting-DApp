import React from "react";

function Navigation({ currentPage, handleNavigation }) {
  return (
    <nav className="nav-menu">
      <button
        className={`nav-button ${currentPage === "dashboard" ? "active" : ""}`}
        onClick={() => handleNavigation("dashboard")}
      >
        📊 Dashboard
      </button>
      <button
        className={`nav-button ${currentPage === "create-poll" ? "active" : ""}`}
        onClick={() => handleNavigation("create-poll")}
      >
        📝 Create Poll
      </button>
    </nav>
  );
}

export default Navigation;
