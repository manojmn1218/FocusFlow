import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  ListChecks,
  Clock,
  CheckCircle2,
  Flame,
  X,
  Trash2,
  CheckCheck,
  ArrowUpDown,
  Tag,
  Timer,
  StickyNote,
  Heart,
  BookTemplate,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useDataContext } from '../context/DataContext';
import type { Task, Priority, Category, TaskFilter, SortOption, Recurrence } from '../types';
import Sidebar from '../components/Sidebar';
import SurveyModal from '../components/SurveyModal';
import StatCard from '../components/StatCard';
import TaskItem from '../components/TaskItem';
import CircularProgress from '../components/CircularProgress';
import Confetti from '../components/Confetti';
import EmptyState from '../components/EmptyState';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

const CATEGORIES: Category[] = ['work', 'personal', 'study', 'health'];
const PRIORITIES: Priority[] = ['high', 'medium', 'low'];
const FILTERS: { label: string; value: TaskFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Completed', value: 'completed' },
];

const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: 'Priority', value: 'priority' },
  { label: 'Created', value: 'date' },
  { label: 'Name', value: 'name' },
  { label: 'Due Date', value: 'dueDate' },
];

const QUOTES = [
  'The secret of getting ahead is getting started. — Mark Twain',
  "It always seems impossible until it's done. — Nelson Mandela",
  'Focus on being productive instead of busy. — Tim Ferriss',
  'Do what you can, with what you have, where you are. — Theodore Roosevelt',
  'Small daily improvements over time lead to stunning results. — Robin Sharma',
  "You don't have to be great to start, but you have to start to be great. — Zig Ziglar",
  'The only way to do great work is to love what you do. — Steve Jobs',
];

function getStreak(tasks: Task[]): number {
  const today = new Date();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const dayTasks = tasks.filter(
      (t) => t.createdAt.slice(0, 10) === dateStr
    );
    if (dayTasks.length === 0) {
      if (i === 0) continue;
      break;
    }
    if (dayTasks.some((t) => t.completed)) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const {
    tasks: userTasks,
    addTask: addTaskApi,
    addBulkTasks,
    toggleTask: toggleTaskApi,
    deleteTask: deleteTaskApi,
    editTask: editTaskApi,
    addSubtask: addSubtaskApi,
    toggleSubtask: toggleSubtaskApi,
    deleteSubtask: deleteSubtaskApi,
    bulkDelete: bulkDeleteApi,
    bulkComplete: bulkCompleteApi,
    clearCompleted: clearCompletedApi,
  } = useDataContext();

  // Input states
  const [text, setText] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [category, setCategory] = useState<Category>('work');
  const [dueDate, setDueDate] = useState('');
  const [taskNotes, setTaskNotes] = useState('');
  const [taskTags, setTaskTags] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [recurrence, setRecurrence] = useState<Recurrence>('none');
  const [showTemplates, setShowTemplates] = useState(false);
  const navigate = useNavigate();

  // Filters & sort
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [catFilter, setCatFilter] = useState<Category | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('priority');

  // Survey modal — show after first signup
  const [showSurvey, setShowSurvey] = useState(() => {
    return user?.surveyCompleted === false;
  });

  // Bulk selection
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Daily quote
  const [quote] = useState(
    () => QUOTES[Math.floor(Math.random() * QUOTES.length)]
  );

  // Task counts per filter
  const filterCounts = useMemo(() => ({
    all: userTasks.length,
    active: userTasks.filter((t) => !t.completed).length,
    completed: userTasks.filter((t) => t.completed).length,
  }), [userTasks]);

  const catCounts = useMemo(() => {
    const counts: Record<string, number> = { all: userTasks.length };
    CATEGORIES.forEach((c) => {
      counts[c] = userTasks.filter((t) => t.category === c).length;
    });
    return counts;
  }, [userTasks]);

  const filteredTasks = useMemo(() => {
    let list = [...userTasks];

    if (filter === 'active') list = list.filter((t) => !t.completed);
    if (filter === 'completed') list = list.filter((t) => t.completed);
    if (catFilter !== 'all') list = list.filter((t) => t.category === catFilter);

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.text.toLowerCase().includes(q) ||
          t.tags?.some((tag) => tag.toLowerCase().includes(q))
      );
    }

    // Sort
    const priorityOrder: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
    list.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      switch (sortBy) {
        case 'priority':
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        case 'date':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'name':
          return a.text.localeCompare(b.text);
        case 'dueDate': {
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        }
        default:
          return 0;
      }
    });

    return list;
  }, [userTasks, filter, catFilter, search, sortBy]);

  const stats = useMemo(() => {
    const total = userTasks.length;
    const done = userTasks.filter((t) => t.completed).length;
    return { total, done, pending: total - done };
  }, [userTasks]);

  const percent = stats.total ? (stats.done / stats.total) * 100 : 0;
  const allDone = stats.total > 0 && stats.done === stats.total;
  const [showConfetti, setShowConfetti] = useState(false);

  // Trigger confetti when all tasks completed
  useEffect(() => {
    if (allDone && stats.total > 0) {
      const t1 = setTimeout(() => setShowConfetti(true), 0);
      const t2 = setTimeout(() => setShowConfetti(false), 3500);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [allDone, stats.total]);
  const streak = useMemo(() => getStreak(userTasks), [userTasks]);

  const addTask = useCallback(() => {
    if (!text.trim()) {
      toast.error('Task text cannot be empty');
      return;
    }

    const tags = taskTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    addTaskApi(text.trim(), priority, category, dueDate || null, taskNotes, tags, recurrence);
    
    setText('');
    setDueDate('');
    setTaskNotes('');
    setTaskTags('');
    setRecurrence('none');
    setShowAddForm(false);
    toast.success('Task added! 🎯');
  }, [text, priority, category, dueDate, taskNotes, taskTags, recurrence, addTaskApi]);

  // Task templates (#11)
  const TEMPLATES = [
    { name: '🌅 Morning Routine', tasks: ['Drink water', 'Stretch for 5 min', 'Review daily goals', 'Check calendar'], cat: 'health' as Category },
    { name: '📋 Weekly Review', tasks: ['Review completed tasks', 'Plan next week', 'Clean inbox', 'Update goals'], cat: 'work' as Category },
    { name: '💻 Dev Sprint', tasks: ['Pull latest code', 'Review PRs', 'Write unit tests', 'Deploy to staging'], cat: 'work' as Category },
    { name: '📚 Study Session', tasks: ['Review notes', 'Read chapter', 'Practice problems', 'Summarize learnings'], cat: 'study' as Category },
  ];

  const applyTemplate = useCallback((template: typeof TEMPLATES[0]) => {
    if (!user) return;
    const newTasks = template.tasks.map((t) => ({
      id: generateId(),
      text: t,
      completed: false,
      priority: 'medium' as Priority,
      category: template.cat,
      dueDate: null,
      createdAt: new Date().toISOString(),
      subtasks: [],
      notes: '',
      tags: [],
      recurrence: 'none' as Recurrence,
    }));
    addBulkTasks(newTasks);
    setShowTemplates(false);
    toast.success(`Added ${newTasks.length} tasks from "${template.name}"`);
  }, [user, addBulkTasks]);

  const toggleTask = useCallback(
    (id: string) => {
      toggleTaskApi(id);
    },
    [toggleTaskApi]
  );

  const deleteTask = useCallback(
    (id: string) => {
      deleteTaskApi(id);
      toast('Task deleted', { icon: '🗑️' });
    },
    [deleteTaskApi]
  );

  const editTask = useCallback(
    (id: string, newText: string) => {
      editTaskApi(id, newText);
    },
    [editTaskApi]
  );

  // Subtask operations
  const addSubtask = useCallback(
    (taskId: string, subtaskText: string) => {
      addSubtaskApi(taskId, subtaskText);
    },
    [addSubtaskApi]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subId: string) => {
      toggleSubtaskApi(taskId, subId);
    },
    [toggleSubtaskApi]
  );

  const deleteSubtask = useCallback(
    (taskId: string, subId: string) => {
      deleteSubtaskApi(taskId, subId);
    },
    [deleteSubtaskApi]
  );

  // Bulk actions
  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    setSelected(new Set(filteredTasks.map((t) => t.id)));
  };

  const bulkDelete = () => {
    if (selected.size === 0) return;
    bulkDeleteApi(Array.from(selected));
    setSelected(new Set());
    setSelectMode(false);
  };

  const bulkComplete = () => {
    if (selected.size === 0) return;
    bulkCompleteApi(Array.from(selected));
    setSelected(new Set());
    setSelectMode(false);
  };

  const clearCompleted = () => {
    const count = userTasks.filter((t) => t.completed).length;
    if (count === 0) {
      toast('No completed tasks to clear');
      return;
    }
    clearCompletedApi();
  };

  // Keyboard shortcut: Ctrl+N to open add form
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        setShowAddForm(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard">
        {/* Header */}
        <motion.div
          className="dashboard__header"
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <h1 className="dashboard__title">Dashboard</h1>
            <p className="dashboard__greeting">
              Welcome back, <strong>{user?.name}</strong> 👋
            </p>
          </div>
        </motion.div>

        {/* Confetti */}
        <Confetti active={showConfetti} />

        {/* Quote */}
        <motion.div
          className="dashboard__quote"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <em>"{quote}"</em>
        </motion.div>

        {/* Quick Actions (#10) */}
        <div className="quick-actions">
          <motion.button className="quick-actions__btn" onClick={() => setShowAddForm(true)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Plus size={18} /> New Task
          </motion.button>
          <motion.button className="quick-actions__btn" onClick={() => navigate('/pomodoro')} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Timer size={18} /> Pomodoro
          </motion.button>
          <motion.button className="quick-actions__btn" onClick={() => navigate('/notes')} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <StickyNote size={18} /> New Note
          </motion.button>
          <motion.button className="quick-actions__btn" onClick={() => navigate('/habits')} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Heart size={18} /> Habits
          </motion.button>
          <motion.button className="quick-actions__btn quick-actions__btn--accent" onClick={() => setShowTemplates((s) => !s)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <BookTemplate size={18} /> Templates
          </motion.button>
        </div>

        {/* Templates Dropdown (#11) */}
        <AnimatePresence>
          {showTemplates && (
            <motion.div className="templates__panel" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
              <div className="templates__grid">
                {TEMPLATES.map((tpl) => (
                  <motion.button key={tpl.name} className="templates__card" onClick={() => applyTemplate(tpl)} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <span className="templates__card-name">{tpl.name}</span>
                    <span className="templates__card-count">{tpl.tasks.length} tasks</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats + Progress Ring */}
        <div className="dashboard__stats-ring">
          <div className="dashboard__stats">
            <StatCard label="Total Tasks" value={stats.total} icon={<ListChecks size={22} />} color="var(--accent)" />
            <StatCard label="Completed" value={stats.done} icon={<CheckCircle2 size={22} />} color="#22c55e" />
            <StatCard label="Pending" value={stats.pending} icon={<Clock size={22} />} color="#f59e0b" />
            <StatCard label="Streak" value={streak} icon={<Flame size={22} />} color="#ef4444" />
          </div>
          <div className="dashboard__ring-wrap">
            <CircularProgress percent={percent} size={120} strokeWidth={8} />
          </div>
        </div>

        {/* Task Section */}
        <div className="dashboard__tasks-section">
          <div className="dashboard__tasks-header">
            <h2>Today's Focus</h2>
            <div className="dashboard__header-actions">
              <button
                className={`dashboard__icon-action ${selectMode ? 'dashboard__icon-action--active' : ''}`}
                onClick={() => {
                  setSelectMode((s) => !s);
                  setSelected(new Set());
                }}
                title="Bulk select"
              >
                <CheckCheck size={18} />
              </button>
              <button
                className="dashboard__icon-action"
                onClick={clearCompleted}
                title="Clear completed"
              >
                <Trash2 size={18} />
              </button>
              <motion.button
                className="dashboard__add-btn"
                onClick={() => setShowAddForm((s) => !s)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {showAddForm ? <X size={18} /> : <Plus size={18} />}
                {showAddForm ? 'Cancel' : 'Add Task'}
              </motion.button>
            </div>
          </div>

          {/* Bulk Actions Toolbar */}
          <AnimatePresence>
            {selectMode && (
              <motion.div
                className="dashboard__bulk-bar"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
              >
                <div className="dashboard__bulk-inner">
                  <span>{selected.size} selected</span>
                  <button onClick={selectAll}>Select All</button>
                  <button onClick={bulkComplete}>
                    <CheckCircle2 size={14} /> Complete
                  </button>
                  <button className="dashboard__bulk-delete" onClick={bulkDelete}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Add Task Form */}
          <AnimatePresence>
            {showAddForm && (
              <motion.div
                className="dashboard__add-form"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <div className="dashboard__add-form-inner">
                  <input
                    className="dashboard__task-input"
                    type="text"
                    placeholder="What needs to be done?"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addTask()}
                    autoFocus
                  />
                  <div className="dashboard__add-row">
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as Priority)}
                      className="dashboard__select"
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p.charAt(0).toUpperCase() + p.slice(1)} Priority
                        </option>
                      ))}
                    </select>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as Category)}
                      className="dashboard__select"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c.charAt(0).toUpperCase() + c.slice(1)}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="dashboard__date-input"
                    />
                    <select value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)} className="dashboard__select">
                      <option value="none">No Repeat</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                  <div className="dashboard__add-row">
                    <div className="dashboard__tag-input-wrap">
                      <Tag size={14} />
                      <input
                        type="text"
                        placeholder="Tags (comma separated)"
                        value={taskTags}
                        onChange={(e) => setTaskTags(e.target.value)}
                        className="dashboard__tag-input"
                      />
                    </div>
                  </div>
                  <textarea
                    className="dashboard__notes-input"
                    placeholder="Add notes (optional)..."
                    value={taskNotes}
                    onChange={(e) => setTaskNotes(e.target.value)}
                    rows={2}
                  />
                  <motion.button
                    className="dashboard__submit-btn"
                    onClick={addTask}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Plus size={18} /> Add Task
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Search & Filters */}
          <div className="dashboard__filters">
            <div className="dashboard__filters-row">
              <div className="dashboard__search-wrap">
                <Search size={16} />
                <input
                  id="task-search"
                  type="text"
                  placeholder="Search tasks... (Ctrl+K)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="dashboard__sort-wrap">
                <ArrowUpDown size={14} />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                >
                  {SORT_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="dashboard__filter-chips">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  className={`filter-chip ${filter === f.value ? 'filter-chip--active' : ''}`}
                  onClick={() => setFilter(f.value)}
                >
                  {f.label}
                  <span className="filter-chip__count">{filterCounts[f.value]}</span>
                </button>
              ))}
              <span className="filter-divider" />
              <button
                className={`filter-chip ${catFilter === 'all' ? 'filter-chip--active' : ''}`}
                onClick={() => setCatFilter('all')}
              >
                All <span className="filter-chip__count">{catCounts.all}</span>
              </button>
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  className={`filter-chip ${catFilter === c ? 'filter-chip--active' : ''}`}
                  onClick={() => setCatFilter(c)}
                >
                  {c} <span className="filter-chip__count">{catCounts[c]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Task List */}
          <ul className="dashboard__task-list">
            <AnimatePresence>
              {filteredTasks.length === 0 && (
                <motion.li initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <EmptyState type={search || filter !== 'all' || catFilter !== 'all' ? 'search' : 'tasks'} />
                </motion.li>
              )}
              {filteredTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={() => toggleTask(task.id)}
                  onDelete={() => deleteTask(task.id)}
                  onEdit={(newText) => editTask(task.id, newText)}
                  selectMode={selectMode}
                  isSelected={selected.has(task.id)}
                  onSelect={() => toggleSelect(task.id)}
                  onAddSubtask={(text) => addSubtask(task.id, text)}
                  onToggleSubtask={(subId) => toggleSubtask(task.id, subId)}
                  onDeleteSubtask={(subId) => deleteSubtask(task.id, subId)}
                />
              ))}
            </AnimatePresence>
          </ul>
        </div>

        {/* Survey Modal — first-time setup */}
        <SurveyModal
          open={showSurvey}
          onClose={() => setShowSurvey(false)}
        />
      </main>
    </div>
  );
}
