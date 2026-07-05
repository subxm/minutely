import React from 'react';
import { History, Info, Upload, LogOut, User } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, user, onLogin, onLogout, onMockLogin }) {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-brand-divider bg-brand-bg/90 backdrop-blur-sm">
      <div className="container mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Logo */}
        <div 
          className="flex cursor-pointer items-center space-x-1"
          onClick={() => setActiveTab('upload')}
        >
          <span className="font-serif text-lg font-semibold italic tracking-tight text-brand-text">
            Minutely<span className="text-brand-text font-normal">.</span>
          </span>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex h-full items-center space-x-2">
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex h-full items-center space-x-2 px-3 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 ${
              activeTab === 'upload'
                ? 'border-brand-accent text-brand-text font-semibold'
                : 'border-transparent text-brand-textMuted hover:text-brand-text'
            }`}
          >
            <Upload size={12} />
            <span>Upload</span>
          </button>
          
          <button
            onClick={() => setActiveTab('history')}
            className={`flex h-full items-center space-x-2 px-3 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 ${
              activeTab === 'history'
                ? 'border-brand-accent text-brand-text font-semibold'
                : 'border-transparent text-brand-textMuted hover:text-brand-text'
            }`}
          >
            <History size={12} />
            <span>History</span>
          </button>

          <button
            onClick={() => setActiveTab('about')}
            className={`flex h-full items-center space-x-2 px-3 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 ${
              activeTab === 'about'
                ? 'border-brand-accent text-brand-text font-semibold'
                : 'border-transparent text-brand-textMuted hover:text-brand-text'
            }`}
          >
            <Info size={12} />
            <span>About</span>
          </button>
        </nav>

        {/* User Auth Section */}
        <div className="flex items-center space-x-3">
          {user ? (
            <div className="flex items-center space-x-2 px-1 py-1 text-xs">
              <img
                src={user.picture || 'https://api.dicebear.com/7.x/bottts/svg?seed=minutely'}
                alt={user.name}
                className="h-5 w-5 rounded-full bg-brand-hover grayscale border border-brand-border"
              />
              <span className="hidden sm:inline font-mono text-[10px] text-brand-textMuted">
                {user.name.split(' ')[0]}
              </span>
              <button
                onClick={onLogout}
                className="text-brand-textTertiary hover:text-brand-text transition-colors p-1"
                title="Sign Out"
              >
                <LogOut size={12} />
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-4">
              <button
                onClick={onLogin}
                className="flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-white bg-brand-accent hover:bg-brand-accentHover rounded active:scale-[0.98]"
              >
                <span>Sign In</span>
              </button>
            </div>
          )}
        </div>
      </div>
      
      {/* Mobile Navigation bar */}
      <div className="flex md:hidden border-t border-brand-divider bg-brand-bg px-4 py-2 justify-around text-[9px] font-semibold uppercase tracking-wider text-brand-textMuted">
        <button
          onClick={() => setActiveTab('upload')}
          className={`flex flex-col items-center space-y-0.5 ${activeTab === 'upload' ? 'text-brand-accent' : ''}`}
        >
          <Upload size={14} />
          <span>Upload</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center space-y-0.5 ${activeTab === 'history' ? 'text-brand-accent' : ''}`}
        >
          <History size={14} />
          <span>History</span>
        </button>
        <button
          onClick={() => setActiveTab('about')}
          className={`flex flex-col items-center space-y-0.5 ${activeTab === 'about' ? 'text-brand-accent' : ''}`}
        >
          <Info size={14} />
          <span>About</span>
        </button>
      </div>
    </header>
  );
}
