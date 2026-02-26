import React from 'react';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-800 bg-slate-900/50 backdrop-blur-md py-12 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
          <div className="space-y-4">
            <h3 className="text-xl font-bold gradient-text uppercase tracking-wider">VoteMaster</h3>
            <p className="text-slate-400 text-sm max-w-xs leading-relaxed">
              Decentralized, transparent, and immutable voting platform powered by Ethereum blockchain technology.
            </p>
          </div>
          
          <div className="space-y-4">
            <h4 className="text-white font-semibold">Tech Stack</h4>
            <div className="flex flex-wrap gap-2">
              {['React', 'Tailwind v4', 'Ethers.js', 'Solidity', 'Foundry'].map(tech => (
                <span key={tech} className="px-3 py-1 bg-slate-800/50 text-slate-400 text-xs font-medium rounded-lg border border-slate-700/50">
                  {tech}
                </span>
              ))}
            </div>
          </div>
          
          <div className="space-y-4">
            <h4 className="text-white font-semibold">Resources</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="https://sepolia.etherscan.io/" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-blue-400 transition-colors flex items-center gap-2">
                  <span>📈</span> View on Etherscan
                </a>
              </li>
              <li>
                <a href="https://sepoliafaucet.com/" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-blue-400 transition-colors flex items-center gap-2">
                  <span>🚰</span> Get Test ETH
                </a>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-slate-500 text-xs">
            &copy; {new Date().getFullYear()} VoteMaster DApp. Built with ❤️ for the community.
          </p>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-950/50 px-3 py-1.5 rounded-full border border-slate-800/50">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
            Ethereum Sepolia Network
          </div>
        </div>
      </div>
    </footer>
  );
}
