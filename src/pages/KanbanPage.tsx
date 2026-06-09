import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, GripVertical, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useDataContext } from '../context/DataContext';
import type { Task, Priority, Category } from '../types';
import Sidebar from '../components/Sidebar';

type KanbanStatus = 'todo' | 'inprogress' | 'done';

const COLUMNS: { status: KanbanStatus; label: string; color: string; emoji: string }[] = [
  { status: 'todo', label: 'To Do', color: '#f59e0b', emoji: '📋' },
  { status: 'inprogress', label: 'In Progress', color: '#3b82f6', emoji: '🔧' },
  { status: 'done', label: 'Done', color: '#22c55e', emoji: '✅' },
];

const priorityColors: Record<Priority, string> = {
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#22c55e',
};

const categoryEmojis: Record<Category, string> = {
  work: '💼',
  personal: '🏠',
  study: '📚',
  health: '💪',
};

// Map tasks to Kanban columns based on backend status
function getKanbanStatus(task: Task): KanbanStatus {
  return (task.kanbanStatus as KanbanStatus) || 'todo';
}

export default function KanbanPage() {
  const { user } = useAuth();
  const { tasks: userTasks, addTask: addTaskApi, deleteTask: deleteTaskApi, moveTask } = useDataContext();
  const [addingTo, setAddingTo] = useState<KanbanStatus | null>(null);
  const [newText, setNewText] = useState('');
  const [newPriority, setNewPriority] = useState<Priority>('medium');
  const [newCategory, setNewCategory] = useState<Category>('work');

  const columns = useMemo(() => {
    const result: Record<KanbanStatus, Task[]> = {
      todo: [],
      inprogress: [],
      done: [],
    };
    userTasks.forEach((task) => {
      const status = getKanbanStatus(task);
      result[status].push(task);
    });
    // Sort by priority within each column
    const pOrder: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
    Object.values(result).forEach((col) =>
      col.sort((a, b) => pOrder[a.priority] - pOrder[b.priority])
    );
    return result;
  }, [userTasks]);

  const addTask = useCallback(() => {
    if (!newText.trim() || !user || !addingTo) return;
    
    addTaskApi(
      newText.trim(),
      newPriority,
      newCategory,
      null, // dueDate
      '',   // notes
      [],   // tags
      'none', // recurrence
      addingTo // kanbanStatus
    );
    
    setNewText('');
    setAddingTo(null);
    toast.success('Card added! 🎴');
  }, [newText, newPriority, newCategory, addingTo, user, addTaskApi]);

  const handleMoveTask = useCallback(
    (taskId: string, to: KanbanStatus) => {
      moveTask(taskId, to);
    },
    [moveTask]
  );

  const handleDeleteTask = useCallback(
    (id: string) => {
      deleteTaskApi(id);
      toast('Card removed', { icon: '🗑️' });
    },
    [deleteTaskApi]
  );

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard kanban-main">
        <motion.div initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="dashboard__title">Kanban Board</h1>
          <p className="dashboard__greeting">Drag your tasks through the workflow</p>
        </motion.div>

        <div className="kanban">
          {COLUMNS.map((col) => (
            <motion.div
              key={col.status}
              className="kanban__column"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="kanban__column-header">
                <div className="kanban__column-title">
                  <span>{col.emoji}</span>
                  <h3>{col.label}</h3>
                  <span className="kanban__column-count">{columns[col.status].length}</span>
                </div>
                <button
                  className="kanban__add-col-btn"
                  onClick={() => setAddingTo(addingTo === col.status ? null : col.status)}
                >
                  {addingTo === col.status ? <X size={16} /> : <Plus size={16} />}
                </button>
              </div>

              {/* Add card form */}
              <AnimatePresence>
                {addingTo === col.status && (
                  <motion.div
                    className="kanban__add-card"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    <input
                      placeholder="Card title..."
                      value={newText}
                      onChange={(e) => setNewText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addTask()}
                      autoFocus
                    />
                    <div className="kanban__add-options">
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
                    </div>
                    <button className="dashboard__submit-btn" onClick={addTask}>
                      <Plus size={14} /> Add Card
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Cards */}
              <div className="kanban__cards">
                <AnimatePresence>
                  {columns[col.status].length === 0 && addingTo !== col.status && (
                    <motion.div className="kanban__empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      No cards yet
                    </motion.div>
                  )}
                  {columns[col.status].map((task) => {
                    const colIdx = COLUMNS.findIndex((c) => c.status === col.status);
                    const canMoveRight = colIdx < COLUMNS.length - 1;
                    const canMoveLeft = colIdx > 0;

                    return (
                      <motion.div
                        key={task.id}
                        className="kanban__card"
                        layout
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        whileHover={{ y: -2 }}
                      >
                        <div className="kanban__card-top">
                          <GripVertical size={14} className="kanban__card-grip" />
                          <span
                            className="kanban__card-priority"
                            style={{ background: priorityColors[task.priority] }}
                          />
                          <span className="kanban__card-text">{task.text}</span>
                        </div>
                        <div className="kanban__card-meta">
                          <span>{categoryEmojis[task.category]}</span>
                          {task.dueDate && (
                            <span className="kanban__card-due">
                              {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </span>
                          )}
                          {task.subtasks && task.subtasks.length > 0 && (
                            <span className="kanban__card-subs">
                              {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length}
                            </span>
                          )}
                        </div>
                        <div className="kanban__card-actions">
                          {canMoveLeft && (
                            <button
                              className="kanban__move-btn"
                              onClick={() => handleMoveTask(task.id, COLUMNS[colIdx - 1].status)}
                              title={`Move to ${COLUMNS[colIdx - 1].label}`}
                            >
                              <ArrowRight size={14} style={{ transform: 'rotate(180deg)' }} />
                            </button>
                          )}
                          {canMoveRight && (
                            <button
                              className="kanban__move-btn kanban__move-btn--right"
                              onClick={() => handleMoveTask(task.id, COLUMNS[colIdx + 1].status)}
                              title={`Move to ${COLUMNS[colIdx + 1].label}`}
                            >
                              <ArrowRight size={14} />
                            </button>
                          )}
                          <button
                            className="kanban__move-btn kanban__move-btn--delete"
                            onClick={() => handleDeleteTask(task.id)}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
}
