import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], desc: 'Open global search' },
  { keys: ['Ctrl', 'N'], desc: 'Add new task' },
  { keys: ['Ctrl', 'B'], desc: 'Toggle sidebar' },
  { keys: ['Ctrl', 'F'], desc: 'Toggle focus mode' },
  { keys: ['?'], desc: 'Show keyboard shortcuts' },
  { keys: ['Esc'], desc: 'Close any modal' },
];

export default function ShortcutsModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="shortcuts__overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            className="shortcuts__modal"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shortcuts__header">
              <Keyboard size={22} />
              <h3>Keyboard Shortcuts</h3>
              <button className="shortcuts__close" onClick={() => setOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="shortcuts__list">
              {SHORTCUTS.map((s) => (
                <div key={s.desc} className="shortcuts__item">
                  <span className="shortcuts__desc">{s.desc}</span>
                  <div className="shortcuts__keys">
                    {s.keys.map((k) => (
                      <kbd key={k} className="shortcuts__kbd">{k}</kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="shortcuts__hint">Press <kbd>?</kbd> to toggle this panel</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
