import { useEffect, useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, CheckSquare, StickyNote, Heart, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDataContext } from '../context/DataContext';

interface SearchResult {
  type: 'task' | 'note' | 'habit' | 'page';
  title: string;
  subtitle?: string;
  path: string;
  icon: React.ReactNode;
}

const PAGES = [
  { title: 'Dashboard', path: '/dashboard' },
  { title: 'Kanban Board', path: '/kanban' },
  { title: 'Analytics', path: '/analytics' },
  { title: 'Calendar', path: '/calendar' },
  { title: 'Habits', path: '/habits' },
  { title: 'Notes', path: '/notes' },
  { title: 'Pomodoro Timer', path: '/pomodoro' },
  { title: 'Profile', path: '/profile' },
  { title: 'Settings', path: '/settings' },
];

export default function SpotlightSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { tasks, notes, habits } = useDataContext();

  // Keyboard shortcut: Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
        setQuery('');
        setSelectedIdx(0);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const results = useMemo<SearchResult[]>(() => {
    if (!query.trim()) {
      return PAGES.map((p) => ({
        type: 'page' as const,
        title: p.title,
        path: p.path,
        icon: <ArrowRight size={16} />,
      }));
    }

    const q = query.toLowerCase();
    const res: SearchResult[] = [];

    // Pages
    PAGES.filter((p) => p.title.toLowerCase().includes(q)).forEach((p) => {
      res.push({ type: 'page', title: p.title, path: p.path, icon: <ArrowRight size={16} /> });
    });

    // Tasks
    tasks
      .filter((t) => t.userId === user?.id && t.text.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((t) => {
        res.push({
          type: 'task',
          title: t.text,
          subtitle: `${t.priority} · ${t.category}`,
          path: '/dashboard',
          icon: <CheckSquare size={16} />,
        });
      });

    // Notes
    notes
      .filter((n) => n.userId === user?.id && (n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)))
      .slice(0, 3)
      .forEach((n) => {
        res.push({
          type: 'note',
          title: n.title,
          subtitle: n.body.slice(0, 60),
          path: '/notes',
          icon: <StickyNote size={16} />,
        });
      });

    // Habits
    habits
      .filter((h) => h.userId === user?.id && h.name.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((h) => {
        res.push({
          type: 'habit',
          title: `${h.emoji} ${h.name}`,
          path: '/habits',
          icon: <Heart size={16} />,
        });
      });

    return res.slice(0, 12);
  }, [query, tasks, notes, habits, user]);

  const handleSelect = useCallback(
    (result: SearchResult) => {
      navigate(result.path);
      setOpen(false);
      setQuery('');
    },
    [navigate]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIdx]) {
      handleSelect(results[selectedIdx]);
    }
  };

  if (!open) return null;

  return (
    <motion.div
      className="spotlight__overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setOpen(false)}
    >
      <motion.div
        className="spotlight__modal"
        initial={{ opacity: 0, y: -20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="spotlight__input-wrap">
          <Search size={20} />
          <input
            className="spotlight__input"
            placeholder="Search tasks, notes, habits, pages..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIdx(0); }}
            onKeyDown={handleKeyDown}
            autoFocus
          />
          <kbd className="spotlight__kbd">Esc</kbd>
        </div>
        <div className="spotlight__results">
          {results.length === 0 && (
            <div className="spotlight__empty">No results found</div>
          )}
          {results.map((r, i) => (
            <button
              key={`${r.type}-${r.title}-${i}`}
              className={`spotlight__result ${i === selectedIdx ? 'spotlight__result--active' : ''}`}
              onClick={() => handleSelect(r)}
              onMouseEnter={() => setSelectedIdx(i)}
            >
              <span className="spotlight__result-icon">{r.icon}</span>
              <div className="spotlight__result-text">
                <span className="spotlight__result-title">{r.title}</span>
                {r.subtitle && <span className="spotlight__result-sub">{r.subtitle}</span>}
              </div>
              <span className="spotlight__result-type">{r.type}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
