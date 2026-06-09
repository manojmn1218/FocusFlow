import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  LogOut,
  Menu,
  X,
  BarChart3,
  CalendarDays,
  StickyNote,
  Timer,
  Settings,
  Heart,
  Columns3,
  Activity,
  ChevronsLeft,
  ChevronsRight,
  Search,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('sidebar_collapsed') === 'true'; } catch { return false; }
  });

  // Persist collapse state
  useEffect(() => {
    localStorage.setItem('sidebar_collapsed', String(collapsed));
  }, [collapsed]);

  // Keyboard: Ctrl+B toggles collapse
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        setCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const initials = user?.name
    ?.split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '??';

  const links = [
    { to: '/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { to: '/kanban', icon: <Columns3 size={20} />, label: 'Kanban Board' },
    { to: '/analytics', icon: <BarChart3 size={20} />, label: 'Analytics' },
    { to: '/calendar', icon: <CalendarDays size={20} />, label: 'Calendar' },
    { to: '/habits', icon: <Heart size={20} />, label: 'Habits' },
    { to: '/notes', icon: <StickyNote size={20} />, label: 'Notes' },
    { to: '/pomodoro', icon: <Timer size={20} />, label: 'Pomodoro' },
    { to: '/activity', icon: <Activity size={20} />, label: 'Activity' },
    { to: '/profile', icon: <User size={20} />, label: 'Profile' },
    { to: '/settings', icon: <Settings size={20} />, label: 'Settings' },
  ];

  const navContent = (showLabels: boolean) => (
    <>
      {/* Logo */}
      <div className="sidebar__logo">
        <img src="/logo.png" alt="FocusFlow" width={36} height={36} />
        {showLabels && <span>FocusFlow</span>}
      </div>

      {/* Avatar */}
      <div className="sidebar__avatar">
        <div className="sidebar__avatar-circle">{initials}</div>
        {showLabels && <span className="sidebar__avatar-name">{user?.name}</span>}
      </div>

      {/* Search shortcut */}
      {showLabels && (
        <button
          className="sidebar__search-btn"
          onClick={() => {
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
          }}
        >
          <Search size={16} />
          <span>Search</span>
          <kbd>⌘K</kbd>
        </button>
      )}

      {/* Nav Links */}
      <nav className="sidebar__nav">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            className={({ isActive }) =>
              `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
            }
            onClick={() => setOpen(false)}
            title={collapsed ? l.label : undefined}
          >
            {l.icon}
            {showLabels && <span>{l.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="sidebar__bottom">
        <ThemeToggle />
        <button className="sidebar__logout" onClick={handleLogout} title={collapsed ? 'Logout' : undefined}>
          <LogOut size={18} />
          {showLabels && <span>Logout</span>}
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button className="sidebar__hamburger" onClick={() => setOpen(true)}>
        <Menu size={24} />
      </button>

      {/* Desktop sidebar */}
      <aside className={`sidebar sidebar--desktop ${collapsed ? 'sidebar--collapsed' : ''}`}>
        {navContent(!collapsed)}
        <button
          className="sidebar__collapse-btn"
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
        </button>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="sidebar__overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="sidebar sidebar--mobile"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            >
              <button className="sidebar__close" onClick={() => setOpen(false)}>
                <X size={22} />
              </button>
              {navContent(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
