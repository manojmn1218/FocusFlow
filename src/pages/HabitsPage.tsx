import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  X,
  Flame,
  Check,
  Trash2,
  Target,
  TrendingUp,
  Award,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useDataContext } from '../context/DataContext';
import Sidebar from '../components/Sidebar';



const EMOJIS = ['💪', '📚', '🏃', '🧘', '💧', '🥗', '😴', '✍️', '🎯', '🧹', '💊', '📱'];
const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

function getStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const sorted = [...dates].sort().reverse();
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  // Must include today or yesterday to have a streak
  if (sorted[0] !== today && sorted[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
    const diff = (prev.getTime() - curr.getTime()) / 86400000;
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}

function getLast7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function HabitsPage() {
  const { user } = useAuth();
  const { habits, addHabit, toggleHabit, deleteHabit } = useDataContext();
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('💪');
  const [newColor, setNewColor] = useState('#3b82f6');

  const userHabits = habits;

  const today = new Date().toISOString().slice(0, 10);
  const last7 = useMemo(() => getLast7Days(), []);

  const handleAddHabit = useCallback(() => {
    if (!newName.trim() || !user) return;
    addHabit(newName.trim(), newEmoji, newColor);
    setNewName('');
    setShowNew(false);
    toast.success('Habit created! 🎯');
  }, [newName, newEmoji, newColor, user, addHabit]);

  const handleToggleHabit = useCallback(
    (habitId: string, date: string) => {
      toggleHabit(habitId, date);
    },
    [toggleHabit]
  );

  const handleDeleteHabit = useCallback(
    (id: string) => {
      deleteHabit(id);
      toast('Habit deleted', { icon: '🗑️' });
    },
    [deleteHabit]
  );

  // Stats
  const todayCount = userHabits.filter((h) =>
    h.completedDates.includes(today)
  ).length;
  const todayTotal = userHabits.length;
  const bestStreak = Math.max(0, ...userHabits.map((h) => getStreak(h.completedDates)));
  const weekCompletion = useMemo(() => {
    if (userHabits.length === 0) return 0;
    let total = 0;
    let done = 0;
    last7.forEach((d) => {
      userHabits.forEach((h) => {
        if (new Date(h.createdAt).toISOString().slice(0, 10) <= d) {
          total++;
          if (h.completedDates.includes(d)) done++;
        }
      });
    });
    return total > 0 ? Math.round((done / total) * 100) : 0;
  }, [userHabits, last7]);

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard">
        <motion.div initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="dashboard__title">Habits</h1>
          <p className="dashboard__greeting">Build consistent routines, one day at a time</p>
        </motion.div>

        {/* Stats */}
        <div className="habits__stats">
          {[
            { icon: <Target size={20} />, label: 'Today', value: `${todayCount}/${todayTotal}`, color: '#3b82f6' },
            { icon: <Flame size={20} />, label: 'Best Streak', value: `${bestStreak} days`, color: '#ef4444' },
            { icon: <TrendingUp size={20} />, label: 'Week Rate', value: `${weekCompletion}%`, color: '#22c55e' },
            { icon: <Award size={20} />, label: 'Total Habits', value: String(todayTotal), color: '#8b5cf6' },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              className="habits__stat-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <div className="habits__stat-icon" style={{ background: s.color }}>
                {s.icon}
              </div>
              <div>
                <div className="habits__stat-value">{s.value}</div>
                <div className="habits__stat-label">{s.label}</div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Add button */}
        <div className="habits__toolbar">
          <motion.button
            className="dashboard__add-btn"
            onClick={() => setShowNew((s) => !s)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {showNew ? <X size={18} /> : <Plus size={18} />}
            {showNew ? 'Cancel' : 'New Habit'}
          </motion.button>
        </div>

        {/* New Habit Form */}
        <AnimatePresence>
          {showNew && (
            <motion.div
              className="habits__new-form"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
            >
              <div className="habits__new-inner">
                <input
                  className="habits__new-name"
                  placeholder="Habit name (e.g., Drink water)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddHabit()}
                  autoFocus
                />
                <div className="habits__new-options">
                  <div className="habits__emoji-picker">
                    <span className="habits__picker-label">Emoji</span>
                    <div className="habits__emoji-grid">
                      {EMOJIS.map((e) => (
                        <button
                          key={e}
                          className={`habits__emoji-btn ${newEmoji === e ? 'habits__emoji-btn--active' : ''}`}
                          onClick={() => setNewEmoji(e)}
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="habits__color-picker-wrap">
                    <span className="habits__picker-label">Color</span>
                    <div className="habits__color-row">
                      {COLORS.map((c) => (
                        <button
                          key={c}
                          className={`notes__color-swatch ${newColor === c ? 'notes__color-swatch--active' : ''}`}
                          style={{ background: c }}
                          onClick={() => setNewColor(c)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <motion.button
                  className="dashboard__submit-btn"
                  onClick={handleAddHabit}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Plus size={16} /> Create Habit
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Habit List with Weekly Grid */}
        <div className="habits__list">
          {/* Day headers */}
          {userHabits.length > 0 && (
            <div className="habits__day-header">
              <div className="habits__habit-info-spacer" />
              {last7.map((d) => {
                const dayOfWeek = new Date(d).getDay();
                const isToday = d === today;
                return (
                  <div key={d} className={`habits__day-label ${isToday ? 'habits__day-label--today' : ''}`}>
                    <span>{DAY_LABELS[dayOfWeek]}</span>
                    <span className="habits__day-num">{new Date(d).getDate()}</span>
                  </div>
                );
              })}
              <div className="habits__streak-header">🔥</div>
            </div>
          )}

          <AnimatePresence>
            {userHabits.length === 0 && (
              <motion.div className="dashboard__empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                No habits yet — create your first one! 🌱
              </motion.div>
            )}
            {userHabits.map((habit) => {
              const streak = getStreak(habit.completedDates);
              return (
                <motion.div
                  key={habit.id}
                  className="habits__row"
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  <div className="habits__habit-info">
                    <span className="habits__habit-emoji">{habit.emoji}</span>
                    <span className="habits__habit-name">{habit.name}</span>
                     <button
                       className="habits__delete-btn"
                       onClick={() => handleDeleteHabit(habit.id)}
                     >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  {last7.map((d) => {
                    const done = habit.completedDates.includes(d);
                    const isCreatedBefore = habit.createdAt.slice(0, 10) <= d;
                    return (
                      <motion.button
                        key={d}
                        className={`habits__cell ${done ? 'habits__cell--done' : ''} ${!isCreatedBefore ? 'habits__cell--disabled' : ''}`}
                        style={done ? { background: habit.color, borderColor: habit.color } : {}}
                         onClick={() => isCreatedBefore && handleToggleHabit(habit.id, d)}
                        whileHover={isCreatedBefore ? { scale: 1.15 } : {}}
                        whileTap={isCreatedBefore ? { scale: 0.85 } : {}}
                      >
                        {done && <Check size={14} />}
                      </motion.button>
                    );
                  })}
                  <div className="habits__streak-badge">
                    {streak > 0 && (
                      <>
                        <Flame size={14} />
                        <span>{streak}</span>
                      </>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
