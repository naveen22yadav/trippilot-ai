import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Plus, LogOut, User } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const navClass = ({ isActive }) =>
    `text-sm font-medium whitespace-nowrap transition px-3 py-1.5 rounded-md ${
      isActive
        ? 'text-navy-900 bg-sand-100'
        : 'text-navy-500 hover:text-navy-900 hover:bg-sand-100/70'
    }`;

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    showToast('Signed out successfully.', 'info');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="shrink-0" onClick={() => setMenuOpen(false)}>
          <Logo />
        </Link>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          <NavLink to="/" end className={navClass}>
            Overview
          </NavLink>
          <NavLink to="/recommend" className={navClass}>
            Discover
          </NavLink>
          <NavLink to="/plan" className={navClass}>
            Plan Trip
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/dashboard" className={navClass}>
              Trips
            </NavLink>
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-navy-900 font-medium px-2.5 py-1.5 rounded-md hover:bg-sand-100 transition"
              >
                <span className="h-7 w-7 rounded-full bg-sand-100 border border-sand-200 text-navy-900 text-xs font-semibold inline-flex items-center justify-center">
                  {user?.name?.[0]?.toUpperCase() || 'U'}
                </span>
                <span className="max-w-[120px] truncate">{user?.name?.split(' ')[0]}</span>
              </Link>
              <Link
                to="/plan"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 bg-navy-900 hover:bg-navy-800 text-white text-sm font-medium px-3.5 py-2 rounded-md transition"
              >
                <Plus className="h-4 w-4 shrink-0" />
                New Trip
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
                className="p-2 rounded-md text-navy-500 hover:text-navy-900 hover:bg-sand-100 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className="whitespace-nowrap text-sm font-medium text-navy-700 hover:text-navy-900 px-3 py-2 rounded-md transition"
              >
                Sign in
              </Link>
              <Link
                to="/plan"
                className="whitespace-nowrap shrink-0 bg-navy-900 hover:bg-navy-800 text-white text-sm font-medium px-4 py-2 rounded-md transition"
              >
                Plan My Trip
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="lg:hidden p-2 rounded-md text-navy-900 hover:bg-sand-100"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="lg:hidden bg-white border-t border-sand-200 px-4 py-4 space-y-1 shadow-card">
          <NavLink to="/" end className={navClass} onClick={() => setMenuOpen(false)}>
            <span className="block py-1">Overview</span>
          </NavLink>
          <NavLink to="/recommend" className={navClass} onClick={() => setMenuOpen(false)}>
            <span className="block py-1">Discover Destinations</span>
          </NavLink>
          <NavLink to="/plan" className={navClass} onClick={() => setMenuOpen(false)}>
            <span className="block py-1">Plan Trip</span>
          </NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" className={navClass} onClick={() => setMenuOpen(false)}>
                <span className="block py-1">My Trips</span>
              </NavLink>
              <NavLink to="/profile" className={navClass} onClick={() => setMenuOpen(false)}>
                <span className="inline-flex items-center gap-2 py-1">
                  <User className="h-4 w-4" /> Profile ({user?.name})
                </span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left text-sm font-medium text-terra-700 px-3 py-2 rounded-md hover:bg-terra-50 transition"
              >
                Sign out
              </button>
            </>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/auth"
                onClick={() => setMenuOpen(false)}
                className="text-center text-sm font-medium text-navy-900 border border-sand-200 py-2.5 rounded-md"
              >
                Sign in
              </Link>
              <Link
                to="/plan"
                onClick={() => setMenuOpen(false)}
                className="text-center text-sm font-medium text-white bg-navy-900 py-2.5 rounded-md"
              >
                Plan My Trip
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
