export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="footer-content">
        <div className="footer-section">
          <p className="footer-title">🚀 Built with Modern Web3 Stack</p>
          <div className="tech-stack">
            <span className="tech-item">⚛️ React</span>
            <span className="tech-item">🔗 Ethers.js</span>
            <span className="tech-item">📜 Solidity</span>
            <span className="tech-item">🌐 IPFS</span>
          </div>
        </div>
        <div className="footer-section">
          <p className="network-info">
            🌍 Deployed on Ethereum Sepolia Testnet
          </p>
          <div className="footer-links">
            <a
              href="https://sepolia.etherscan.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              📈 View on Etherscan
            </a>
            <a
              href="https://sepoliafaucet.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              🚰 Get Test ETH
            </a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <p>&copy; 2024 VoteMaster DApp. Decentralized voting for everyone.</p>
      </div>
    </footer>
  );
}
