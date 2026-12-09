import { Flame, LogOut, Moon, Plus, Search, Settings, Sun, X } from 'lucide-react';
import Avatar from './Avatar';

export default function Navbar({
  user,
  searchQuery,
  onSearchChange,
  onOpenCreate,
  onOpenAccount,
  onLogout,
  theme,
  onToggleTheme,
  onSelectHome,
}) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button type="button" className="brand" onClick={onSelectHome}>
          <span className="brand-icon">
            <Flame size={20} strokeWidth={2.4} />
          </span>
          <span className="brand-text">
            thread<span className="brand-accent">it</span>
          </span>
        </button>

        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search posts, topics, or u/authors..."
            aria-label="Search posts"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="navbar-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenCreate}
          >
            <Plus size={16} />
            <span>Create</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <button
            type="button"
            className="user-pill"
            onClick={onOpenAccount}
            title="Account settings"
          >
            <Avatar username={user.username} avatarUrl={user.avatar} size={28} />
            <span className="user-pill-name">u/{user.username}</span>
            <Settings size={14} className="muted-icon" />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onLogout}
            title="Log out"
            aria-label="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
