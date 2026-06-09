import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useDataContext } from '../context/DataContext';
import type { Task, Priority, Category } from '../types';
import Sidebar from '../components/Sidebar';

const PRIORITY_COLORS: Record<Priority, string> = {
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#22c55e',
};

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

export default function CalendarPage() {
  const { user } = useAuth();
  const { tasks: userTasks, addTask: addTaskApi, toggleTask: toggleTaskApi } = useDataContext();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newText, setNewText] = useState('');
  const [newPriority, setNewPriority] = useState<Priority>('medium');
  const [newCategory, setNewCategory] = useState<Category>('work');

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const todayStr = new Date().toISOString().slice(0, 10);

  // Tasks grouped by due date
  const tasksByDate = useMemo(() => {
    const map: Record<string, Task[]> = {};
    userTasks.forEach((t) => {
      if (t.dueDate) {
        if (!map[t.dueDate]) map[t.dueDate] = [];
        map[t.dueDate].push(t);
      }
    });
    return map;
  }, [userTasks]);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
    setSelectedDate(null);
  };

  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
    setSelectedDate(null);
  };

  const selectedTasks = selectedDate ? (tasksByDate[selectedDate] || []) : [];

  const addQuickTask = () => {
    if (!newText.trim() || !user || !selectedDate) return;
    addTaskApi(
      newText.trim(),
      newPriority,
      newCategory,
      selectedDate,
      '', // notes
      [], // tags
      'none' // recurrence
    );
    setNewText('');
    setShowAddForm(false);
    toast.success('Task added to calendar! 📅');
  };

  const toggleTask = (id: string) => {
    toggleTaskApi(id);
  };

  // Build calendar grid cells
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard">
        <motion.div initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="dashboard__title">Calendar</h1>
          <p className="dashboard__greeting">View tasks by due date</p>
        </motion.div>

        <motion.div
          className="calendar"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          {/* Month Nav */}
          <div className="calendar__header">
            <button className="calendar__nav-btn" onClick={prevMonth}>
              <ChevronLeft size={20} />
            </button>
            <h2 className="calendar__month-title">
              {MONTHS[month]} {year}
            </h2>
            <button className="calendar__nav-btn" onClick={nextMonth}>
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Day names */}
          <div className="calendar__grid calendar__grid--header">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="calendar__day-name">{d}</div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="calendar__grid">
            {cells.map((day, idx) => {
              if (day === null) return <div key={`e-${idx}`} className="calendar__cell calendar__cell--empty" />;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayTaskList = tasksByDate[dateStr] || [];
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;

              return (
                <motion.div
                  key={dateStr}
                  className={`calendar__cell ${isToday ? 'calendar__cell--today' : ''} ${isSelected ? 'calendar__cell--selected' : ''}`}
                  onClick={() => setSelectedDate(dateStr)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="calendar__day-num">{day}</span>
                  {dayTaskList.length > 0 && (
                    <div className="calendar__dots">
                      {dayTaskList.slice(0, 3).map((t) => (
                        <span
                          key={t.id}
                          className="calendar__dot"
                          style={{ background: PRIORITY_COLORS[t.priority] }}
                        />
                      ))}
                      {dayTaskList.length > 3 && (
                        <span className="calendar__dot-more">+{dayTaskList.length - 3}</span>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Day Detail Panel */}
        <AnimatePresence>
          {selectedDate && (
            <motion.div
              className="calendar__detail"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
            >
              <div className="calendar__detail-header">
                <h3>
                  {new Date(selectedDate + 'T00:00').toLocaleDateString('en-US', {
                    weekday: 'long', month: 'long', day: 'numeric',
                  })}
                </h3>
                <div className="calendar__detail-actions">
                  <button
                    className="dashboard__add-btn"
                    onClick={() => setShowAddForm((s) => !s)}
                  >
                    {showAddForm ? <X size={16} /> : <Plus size={16} />}
                    {showAddForm ? 'Cancel' : 'Add'}
                  </button>
                </div>
              </div>

              {showAddForm && (
                <div className="calendar__quick-add">
                  <input
                    placeholder="Quick add task..."
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addQuickTask()}
                    autoFocus
                  />
                  <select value={newPriority} onChange={(e) => setNewPriority(e.target.value as Priority)}>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  <select value={newCategory} onChange={(e) => setNewCategory(e.target.value as Category)}>
                    <option value="work">Work</option>
                    <option value="personal">Personal</option>
                    <option value="study">Study</option>
                    <option value="health">Health</option>
                  </select>
                  <button className="dashboard__submit-btn" onClick={addQuickTask}>
                    <Plus size={16} /> Add
                  </button>
                </div>
              )}

              {selectedTasks.length === 0 ? (
                <p className="calendar__no-tasks">No tasks for this day</p>
              ) : (
                <ul className="calendar__task-list">
                  {selectedTasks.map((t) => (
                    <li
                      key={t.id}
                      className={`calendar__task ${t.completed ? 'calendar__task--done' : ''}`}
                      onClick={() => toggleTask(t.id)}
                    >
                      <span
                        className="calendar__task-dot"
                        style={{ background: PRIORITY_COLORS[t.priority] }}
                      />
                      <span className="calendar__task-text">{t.text}</span>
                      {t.completed && <span className="calendar__task-check">✓</span>}
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
