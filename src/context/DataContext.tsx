import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../services/api';
import type { Task, Habit, Note, PomodoroSettings, Subtask, Priority, Category, Recurrence } from '../types';
import toast from 'react-hot-toast';

interface DataContextType {
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
  pomodoroSettings: PomodoroSettings;
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  
  // Task Actions
  addTask: (text: string, priority: Priority, category: Category, dueDate: string | null, notes: string, tags: string[], recurrence: Recurrence, kanbanStatus?: 'todo' | 'inprogress' | 'done') => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  editTask: (id: string, text: string) => Promise<void>;
  addSubtask: (taskId: string, text: string) => Promise<void>;
  toggleSubtask: (taskId: string, subId: string) => Promise<void>;
  deleteSubtask: (taskId: string, subId: string) => Promise<void>;
  bulkDelete: (ids: string[]) => Promise<void>;
  bulkComplete: (ids: string[]) => Promise<void>;
  clearCompleted: () => Promise<void>;
  moveTask: (taskId: string, to: 'todo' | 'inprogress' | 'done') => Promise<void>;
  addBulkTasks: (newTasks: Omit<Task, 'userId'>[]) => Promise<void>;

  // Habit Actions
  addHabit: (name: string, emoji: string, color: string) => Promise<void>;
  toggleHabit: (id: string, date: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;

  // Note Actions
  addNote: (title: string, body: string, color: string) => Promise<void>;
  updateNote: (id: string, updates: Partial<Omit<Note, 'id' | 'userId' | 'createdAt'>>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;

  // Pomodoro Actions
  updatePomodoroSettings: (settings: Partial<PomodoroSettings>) => Promise<void>;
}

const DataContext = createContext<DataContextType | null>(null);

const DEFAULT_POMODORO_SETTINGS: PomodoroSettings = {
  workDuration: 25,
  shortBreak: 5,
  longBreak: 15,
  longBreakInterval: 4,
};

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [pomodoroSettings, setPomodoroSettings] = useState<PomodoroSettings>(DEFAULT_POMODORO_SETTINGS);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [fetchedTasks, fetchedHabits, fetchedNotes, fetchedSettings] = await Promise.all([
        api.get<Task[]>('/tasks'),
        api.get<Habit[]>('/habits'),
        api.get<Note[]>('/notes'),
        api.get<PomodoroSettings>('/settings/pomodoro'),
      ]);
      setTasks(fetchedTasks);
      setHabits(fetchedHabits);
      setNotes(fetchedNotes);
      setPomodoroSettings(fetchedSettings);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (_err: any) {
      // Fall back to localStorage for static deployments (GitHub Pages)
      try {
        const localTasks = localStorage.getItem(`focusflow_tasks_${user.id}`);
        const localHabits = localStorage.getItem(`focusflow_habits_${user.id}`);
        const localNotes = localStorage.getItem(`focusflow_notes_${user.id}`);
        const localSettings = localStorage.getItem(`focusflow_pomo_${user.id}`);

        if (localTasks) setTasks(JSON.parse(localTasks));
        if (localHabits) setHabits(JSON.parse(localHabits));
        if (localNotes) setNotes(JSON.parse(localNotes));
        if (localSettings) setPomodoroSettings(JSON.parse(localSettings));
      } catch {
        // Local parse error
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Automatically refresh/fetch data on login
  useEffect(() => {
    const timer = setTimeout(() => {
      if (user) {
        refreshData();
      } else {
        // Clear state on logout
        setTasks([]);
        setHabits([]);
        setNotes([]);
        setPomodoroSettings(DEFAULT_POMODORO_SETTINGS);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [user, refreshData]);

  // Sync state to local storage for offline / static host persistence
  useEffect(() => {
    if (user) localStorage.setItem(`focusflow_tasks_${user.id}`, JSON.stringify(tasks));
  }, [user, tasks]);

  useEffect(() => {
    if (user) localStorage.setItem(`focusflow_habits_${user.id}`, JSON.stringify(habits));
  }, [user, habits]);

  useEffect(() => {
    if (user) localStorage.setItem(`focusflow_notes_${user.id}`, JSON.stringify(notes));
  }, [user, notes]);

  useEffect(() => {
    if (user) localStorage.setItem(`focusflow_pomo_${user.id}`, JSON.stringify(pomodoroSettings));
  }, [user, pomodoroSettings]);

  // ==========================================
  // TASK ACTIONS
  // ==========================================

  const addTask = useCallback(async (
    text: string,
    priority: Priority,
    category: Category,
    dueDate: string | null,
    notes: string,
    tags: string[],
    recurrence: Recurrence,
    kanbanStatus?: 'todo' | 'inprogress' | 'done'
  ) => {
    try {
      const newTask = await api.post<Task>('/tasks', {
        text,
        priority,
        category,
        dueDate,
        notes,
        tags,
        recurrence,
        kanbanStatus: kanbanStatus || 'todo',
        completed: kanbanStatus === 'done'
      });
      setTasks((prev) => [...prev, newTask]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.message || 'Error adding task');
      throw err;
    }
  }, []);

  const addBulkTasks = useCallback(async (newTasksList: Omit<Task, 'userId'>[]) => {
    try {
      // For templates, we can create multiple tasks sequentially or in parallel
      const created = await Promise.all(
        newTasksList.map((t) => api.post<Task>('/tasks', t))
      );
      setTasks((prev) => [...prev, ...created]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.message || 'Error adding tasks from template');
      throw err;
    }
  }, []);

  const toggleTask = useCallback(async (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const nextCompleted = !task.completed;
    
    // Update local state first (optimistic)
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: nextCompleted, kanbanStatus: nextCompleted ? 'done' : 'todo' } : t))
    );

    try {
      await api.put(`/tasks/${id}`, {
        completed: nextCompleted,
        kanbanStatus: nextCompleted ? 'done' : 'todo',
      });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      // Rollback on failure
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, completed: task.completed, kanbanStatus: task.kanbanStatus } : t))
      );
      toast.error(err.message || 'Error updating task');
    }
  }, [tasks]);

  const deleteTask = useCallback(async (id: string) => {
    const original = [...tasks];
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await api.delete(`/tasks/${id}`);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setTasks(original); // Rollback
      toast.error(err.message || 'Error deleting task');
    }
  }, [tasks]);

  const editTask = useCallback(async (id: string, text: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, text } : t)));
    try {
      await api.put(`/tasks/${id}`, { text });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.message || 'Error updating task text');
      refreshData();
    }
  }, [refreshData]);

  const addSubtask = useCallback(async (taskId: string, text: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    
    const newSub: Subtask = { id: Date.now().toString(36) + Math.random().toString(36).slice(2), text, completed: false };
    const updatedSubs = [...(task.subtasks || []), newSub];
    
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, subtasks: updatedSubs } : t))
    );
    try {
      await api.put(`/tasks/${taskId}`, { subtasks: updatedSubs });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.message || 'Error saving subtask');
      refreshData();
    }
  }, [tasks, refreshData]);

  const toggleSubtask = useCallback(async (taskId: string, subId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const updatedSubs = (task.subtasks || []).map((s) =>
      s.id === subId ? { ...s, completed: !s.completed } : s
    );

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, subtasks: updatedSubs } : t))
    );
    try {
      await api.put(`/tasks/${taskId}`, { subtasks: updatedSubs });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.message || 'Error updating subtask');
      refreshData();
    }
  }, [tasks, refreshData]);

  const deleteSubtask = useCallback(async (taskId: string, subId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const updatedSubs = (task.subtasks || []).filter((s) => s.id !== subId);

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, subtasks: updatedSubs } : t))
    );
    try {
      await api.put(`/tasks/${taskId}`, { subtasks: updatedSubs });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.message || 'Error deleting subtask');
      refreshData();
    }
  }, [tasks, refreshData]);

  const bulkDelete = useCallback(async (ids: string[]) => {
    const original = [...tasks];
    setTasks((prev) => prev.filter((t) => !ids.includes(t.id)));
    try {
      await api.post('/tasks/bulk-delete', { ids });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setTasks(original);
      toast.error(err.message || 'Error completing bulk delete');
    }
  }, [tasks]);

  const bulkComplete = useCallback(async (ids: string[]) => {
    const original = [...tasks];
    setTasks((prev) =>
      prev.map((t) => (ids.includes(t.id) ? { ...t, completed: true, kanbanStatus: 'done' } : t))
    );
    try {
      await api.post('/tasks/bulk-complete', { ids });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setTasks(original);
      toast.error(err.message || 'Error completing bulk action');
    }
  }, [tasks]);

  const clearCompleted = useCallback(async () => {
    const completedIds = tasks.filter((t) => t.completed).map((t) => t.id);
    if (completedIds.length === 0) return;

    const original = [...tasks];
    setTasks((prev) => prev.filter((t) => !t.completed));
    try {
      await api.post('/tasks/bulk-delete', { ids: completedIds });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setTasks(original);
      toast.error(err.message || 'Error clearing completed tasks');
    }
  }, [tasks]);

  const moveTask = useCallback(async (taskId: string, to: 'todo' | 'inprogress' | 'done') => {
    const original = [...tasks];
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, kanbanStatus: to, completed: to === 'done' }
          : t
      )
    );

    try {
      await api.put(`/tasks/${taskId}`, {
        kanbanStatus: to,
        completed: to === 'done',
      });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setTasks(original);
      toast.error(err.message || 'Error moving card');
    }
  }, [tasks]);

  // ==========================================
  // HABIT ACTIONS
  // ==========================================

  const addHabit = useCallback(async (name: string, emoji: string, color: string) => {
    try {
      const newHabit = await api.post<Habit>('/habits', { name, emoji, color });
      setHabits((prev) => [...prev, newHabit]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.message || 'Error adding habit');
      throw err;
    }
  }, []);

  const toggleHabit = useCallback(async (id: string, date: string) => {
    const habit = habits.find((h) => h.id === id);
    if (!habit) return;

    const alreadyCompleted = habit.completedDates.includes(date);
    const updatedDates = alreadyCompleted
      ? habit.completedDates.filter((d) => d !== date)
      : [...habit.completedDates, date];

    // Optimistic state
    setHabits((prev) =>
      prev.map((h) => (h.id === id ? { ...h, completedDates: updatedDates } : h))
    );

    try {
      await api.put(`/habits/${id}`, { completedDates: updatedDates });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      // Revert state
      setHabits((prev) =>
        prev.map((h) => (h.id === id ? { ...h, completedDates: habit.completedDates } : h))
      );
      toast.error(err.message || 'Error toggling habit completion');
    }
  }, [habits]);

  const deleteHabit = useCallback(async (id: string) => {
    const original = [...habits];
    setHabits((prev) => prev.filter((h) => h.id !== id));
    try {
      await api.delete(`/habits/${id}`);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setHabits(original);
      toast.error(err.message || 'Error deleting habit');
    }
  }, [habits]);

  // ==========================================
  // NOTE ACTIONS
  // ==========================================

  const addNote = useCallback(async (title: string, body: string, color: string) => {
    try {
      const newNote = await api.post<Note>('/notes', { title, body, color });
      setNotes((prev) => [newNote, ...prev]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.message || 'Error creating note');
      throw err;
    }
  }, []);

  const updateNote = useCallback(async (id: string, updates: Partial<Omit<Note, 'id' | 'userId' | 'createdAt'>>) => {
    const original = [...notes];
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n))
    );
    try {
      await api.put(`/notes/${id}`, updates);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setNotes(original);
      toast.error(err.message || 'Error updating note');
    }
  }, [notes]);

  const deleteNote = useCallback(async (id: string) => {
    const original = [...notes];
    setNotes((prev) => prev.filter((n) => n.id !== id));
    try {
      await api.delete(`/notes/${id}`);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setNotes(original);
      toast.error(err.message || 'Error deleting note');
    }
  }, [notes]);

  // ==========================================
  // POMODORO SETTINGS ACTIONS
  // ==========================================

  const updatePomodoroSettings = useCallback(async (settings: Partial<PomodoroSettings>) => {
    const original = { ...pomodoroSettings };
    setPomodoroSettings((prev) => ({ ...prev, ...settings }));
    try {
      await api.put('/settings/pomodoro', settings);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setPomodoroSettings(original);
      toast.error(err.message || 'Error updating settings');
    }
  }, [pomodoroSettings]);

  return (
    <DataContext.Provider
      value={{
        tasks,
        habits,
        notes,
        pomodoroSettings,
        loading,
        error,
        refreshData,
        addTask,
        addBulkTasks,
        toggleTask,
        deleteTask,
        editTask,
        addSubtask,
        toggleSubtask,
        deleteSubtask,
        bulkDelete,
        bulkComplete,
        clearCompleted,
        moveTask,
        addHabit,
        toggleHabit,
        deleteHabit,
        addNote,
        updateNote,
        deleteNote,
        updatePomodoroSettings,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDataContext() {
  const context = useContext(DataContext);
  if (!context) throw new Error('useDataContext must be used within a DataProvider');
  return context;
}
