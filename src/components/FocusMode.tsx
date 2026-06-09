import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Focus, X, Play, Pause, RotateCcw, CheckCircle2 } from 'lucide-react';
import { useDataContext } from '../context/DataContext';
import type { Task } from '../types';

export default function FocusMode() {
  const [active, setActive] = useState(false);
  const [currentTask, setCurrentTask] = useState<Task | null>(null);
  const [timer, setTimer] = useState(25 * 60); // 25 min default
  const [running, setRunning] = useState(false);
  const { tasks, toggleTask } = useDataContext();

  // Keyboard: Ctrl+F toggles focus mode
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        setActive((a) => !a);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Timer tick
  useEffect(() => {
    if (!running || timer <= 0) return;
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [running, timer]);

  const activeTasks = tasks.filter((t) => !t.completed);

  const completeTask = useCallback(() => {
    if (!currentTask) return;
    toggleTask(currentTask.id);
    setCurrentTask(null);
    setRunning(false);
    setTimer(25 * 60);
  }, [currentTask, toggleTask]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  if (!active) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="focus-mode"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <button className="focus-mode__exit" onClick={() => { setActive(false); setRunning(false); }}>
          <X size={20} /> Exit Focus
        </button>

        <div className="focus-mode__content">
          <motion.div
            className="focus-mode__icon"
            animate={{ scale: running ? [1, 1.05, 1] : 1 }}
            transition={{ repeat: running ? Infinity : 0, duration: 2 }}
          >
            <Focus size={36} />
          </motion.div>

          <h2 className="focus-mode__title">Focus Mode</h2>

          {!currentTask ? (
            <div className="focus-mode__picker">
              <p>Pick a task to focus on:</p>
              <div className="focus-mode__task-list">
                {activeTasks.length === 0 && (
                  <p className="focus-mode__empty">No active tasks — add one from the Dashboard!</p>
                )}
                {activeTasks.slice(0, 8).map((t) => (
                  <motion.button
                    key={t.id}
                    className="focus-mode__task-option"
                    onClick={() => { setCurrentTask(t); setTimer(25 * 60); setRunning(false); }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <span className={`focus-mode__priority focus-mode__priority--${t.priority}`} />
                    {t.text}
                  </motion.button>
                ))}
              </div>
            </div>
          ) : (
            <div className="focus-mode__session">
              <div className="focus-mode__current-task">
                <span className={`focus-mode__priority focus-mode__priority--${currentTask.priority}`} />
                {currentTask.text}
              </div>

              <div className="focus-mode__timer">{formatTime(timer)}</div>

              <div className="focus-mode__controls">
                <motion.button
                  className="focus-mode__btn"
                  onClick={() => setRunning((r) => !r)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {running ? <Pause size={20} /> : <Play size={20} />}
                  {running ? 'Pause' : 'Start'}
                </motion.button>
                <motion.button
                  className="focus-mode__btn focus-mode__btn--secondary"
                  onClick={() => { setTimer(25 * 60); setRunning(false); }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <RotateCcw size={18} /> Reset
                </motion.button>
                <motion.button
                  className="focus-mode__btn focus-mode__btn--complete"
                  onClick={completeTask}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <CheckCircle2 size={18} /> Done
                </motion.button>
              </div>

              <button
                className="focus-mode__change"
                onClick={() => { setCurrentTask(null); setRunning(false); setTimer(25 * 60); }}
              >
                Change task
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
