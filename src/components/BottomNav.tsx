import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  Timer,
  StickyNote,
  User,
} from 'lucide-react';

const links = [
  { to: '/dashboard', icon: <LayoutDashboard size={20} />, label: 'Home' },
  { to: '/analytics', icon: <BarChart3 size={20} />, label: 'Analytics' },
  { to: '/pomodoro', icon: <Timer size={20} />, label: 'Timer' },
  { to: '/notes', icon: <StickyNote size={20} />, label: 'Notes' },
  { to: '/profile', icon: <User size={20} />, label: 'Profile' },
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav">
      {links.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          className={({ isActive }) =>
            `bottom-nav__link ${isActive ? 'bottom-nav__link--active' : ''}`
          }
        >
          {l.icon}
          <span>{l.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
