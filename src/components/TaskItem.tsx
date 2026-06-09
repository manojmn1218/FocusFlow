import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Calendar, Edit3, Check, X, ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { useState } from 'react';
import type { Task, Priority, Category } from '../types';

interface Props {
  task: Task;
  onToggle: () => void;
  onDelete: () => void;
  onEdit: (text: string) => void;
  selectMode?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  onAddSubtask?: (text: string) => void;
  onToggleSubtask?: (subId: string) => void;
  onDeleteSubtask?: (subId: string) => void;
}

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

export default function TaskItem({
  task,
  onToggle,
  onDelete,
  onEdit,
  selectMode = false,
  isSelected = false,
  onSelect,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(task.text);
  const [expanded, setExpanded] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');

  const handleSave = () => {
    const trimmed = editText.trim();
    if (trimmed && trimmed !== task.text) {
      onEdit(trimmed);
    }
    setEditing(false);
  };

  const isOverdue =
    task.dueDate && !task.completed && new Date(task.dueDate) < new Date();

  const subtasks = task.subtasks || [];
  const subtasksDone = subtasks.filter((s) => s.completed).length;
  const hasMeta = subtasks.length > 0 || (task.tags && task.tags.length > 0) || task.notes;

  return (
    <motion.li
      className={`task-item ${task.completed ? 'task-item--completed' : ''} ${isOverdue ? 'task-item--overdue' : ''} ${isSelected ? 'task-item--selected' : ''}`}
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="task-item__main-row">
        <div className="task-item__left">
          {selectMode ? (
            <motion.button
              className={`task-item__select ${isSelected ? 'task-item__select--on' : ''}`}
              onClick={onSelect}
              whileTap={{ scale: 0.85 }}
            >
              {isSelected && <Check size={14} />}
            </motion.button>
          ) : (
            <motion.button
              className={`task-item__check ${task.completed ? 'task-item__check--done' : ''}`}
              onClick={onToggle}
              whileTap={{ scale: 0.85 }}
            >
              {task.completed && <Check size={14} />}
            </motion.button>
          )}

          {editing ? (
            <div className="task-item__edit-row">
              <input
                className="task-item__edit-input"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                  if (e.key === 'Escape') setEditing(false);
                }}
                autoFocus
              />
              <button className="task-item__icon-btn task-item__icon-btn--save" onClick={handleSave}>
                <Check size={14} />
              </button>
              <button className="task-item__icon-btn" onClick={() => setEditing(false)}>
                <X size={14} />
              </button>
            </div>
          ) : (
            <span className="task-item__text" onDoubleClick={() => setEditing(true)}>
              {task.text}
            </span>
          )}
        </div>

        <div className="task-item__right">
          {/* Tags */}
          {task.tags && task.tags.length > 0 && (
            <div className="task-item__tags">
              {task.tags.slice(0, 2).map((tag) => (
                <span key={tag} className="task-item__tag">#{tag}</span>
              ))}
              {task.tags.length > 2 && (
                <span className="task-item__tag">+{task.tags.length - 2}</span>
              )}
            </div>
          )}

          {/* Subtask count */}
          {subtasks.length > 0 && (
            <span className="task-item__subtask-count">
              {subtasksDone}/{subtasks.length}
            </span>
          )}

          <span className="task-item__category">{categoryEmojis[task.category]}</span>
          <span
            className="task-item__priority"
            style={{ background: priorityColors[task.priority] }}
          >
            {task.priority}
          </span>
          {task.dueDate && (
            <span className={`task-item__due ${isOverdue ? 'task-item__due--overdue' : ''}`}>
              <Calendar size={12} />
              {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          )}

          {hasMeta && (
            <button
              className="task-item__icon-btn"
              onClick={() => setExpanded((e) => !e)}
            >
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}

          {!editing && (
            <button className="task-item__icon-btn" onClick={() => setEditing(true)}>
              <Edit3 size={14} />
            </button>
          )}
          <button className="task-item__icon-btn task-item__icon-btn--delete" onClick={onDelete}>
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Expanded details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            className="task-item__expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            {/* Notes */}
            {task.notes && (
              <div className="task-item__notes-section">
                <span className="task-item__meta-label">Notes:</span>
                <p className="task-item__notes-text">{task.notes}</p>
              </div>
            )}

            {/* Subtasks */}
            <div className="task-item__subtasks">
              <span className="task-item__meta-label">
                Subtasks ({subtasksDone}/{subtasks.length})
              </span>
              {subtasks.map((sub) => (
                <div
                  key={sub.id}
                  className={`task-item__subtask ${sub.completed ? 'task-item__subtask--done' : ''}`}
                >
                  <button
                    className={`task-item__sub-check ${sub.completed ? 'task-item__sub-check--done' : ''}`}
                    onClick={() => onToggleSubtask?.(sub.id)}
                  >
                    {sub.completed && <Check size={10} />}
                  </button>
                  <span>{sub.text}</span>
                  <button
                    className="task-item__icon-btn task-item__icon-btn--delete"
                    onClick={() => onDeleteSubtask?.(sub.id)}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
              {/* Add subtask */}
              <div className="task-item__add-sub">
                <input
                  placeholder="Add subtask..."
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newSubtask.trim()) {
                      onAddSubtask?.(newSubtask.trim());
                      setNewSubtask('');
                    }
                  }}
                />
                <button
                  onClick={() => {
                    if (newSubtask.trim()) {
                      onAddSubtask?.(newSubtask.trim());
                      setNewSubtask('');
                    }
                  }}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
