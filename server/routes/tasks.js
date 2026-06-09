import express from 'express';
import { query } from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/tasks - Fetch all tasks for active user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const tasks = await query(
      `SELECT id, text, completed, priority, category, due_date as "dueDate", 
              created_at as "createdAt", user_id as "userId", subtasks, notes, tags, 
              recurrence, kanban_status as "kanbanStatus"
       FROM tasks 
       WHERE user_id = $1`,
      [req.user.id]
    );

    // Format tasks to match frontend interface format (UUID string userId)
    const formatted = tasks.rows.map((t) => ({
      ...t,
      userId: String(t.userId),
      dueDate: t.dueDate ? t.dueDate.toISOString().slice(0, 10) : null
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Fetch tasks error:', error);
    res.status(500).json({ error: 'Internal server error fetching tasks' });
  }
});

// POST /api/tasks - Create a task
router.post('/', authenticateToken, async (req, res) => {
  const {
    id,
    text,
    completed,
    priority,
    category,
    dueDate,
    subtasks,
    notes,
    tags,
    recurrence,
    kanbanStatus,
  } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Task text is required' });
  }

  // Client creates random string IDs. If not present, we create a timestamp-based ID.
  const taskId = id || (Date.now().toString(36) + Math.random().toString(36).slice(2));

  try {
    const result = await query(
      `INSERT INTO tasks (id, user_id, text, completed, priority, category, due_date, subtasks, notes, tags, recurrence, kanban_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id, text, completed, priority, category, due_date as "dueDate", 
                 created_at as "createdAt", user_id as "userId", subtasks, notes, tags, 
                 recurrence, kanban_status as "kanbanStatus"`,
      [
        taskId,
        req.user.id,
        text.trim(),
        completed || false,
        priority || 'medium',
        category || 'work',
        dueDate ? new Date(dueDate) : null,
        JSON.stringify(subtasks || []),
        notes || '',
        tags || [],
        recurrence || 'none',
        kanbanStatus || 'todo',
      ]
    );

    const task = result.rows[0];
    res.status(201).json({
      ...task,
      userId: String(task.userId),
      dueDate: task.dueDate ? task.dueDate.toISOString().slice(0, 10) : null
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Internal server error creating task' });
  }
});

// PUT /api/tasks/:id - Update an individual task
router.put('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const {
    text,
    completed,
    priority,
    category,
    dueDate,
    subtasks,
    notes,
    tags,
    recurrence,
    kanbanStatus,
  } = req.body;

  try {
    // Verify ownership
    const checkOwnership = await query('SELECT user_id FROM tasks WHERE id = $1', [id]);
    if (checkOwnership.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    if (checkOwnership.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to edit this task' });
    }

    const updated = await query(
      `UPDATE tasks
       SET text = COALESCE($1, text),
           completed = COALESCE($2, completed),
           priority = COALESCE($3, priority),
           category = COALESCE($4, category),
           due_date = $5,
           subtasks = COALESCE($6, subtasks),
           notes = COALESCE($7, notes),
           tags = COALESCE($8, tags),
           recurrence = COALESCE($9, recurrence),
           kanban_status = COALESCE($10, kanban_status)
       WHERE id = $11
       RETURNING id, text, completed, priority, category, due_date as "dueDate", 
                 created_at as "createdAt", user_id as "userId", subtasks, notes, tags, 
                 recurrence, kanban_status as "kanbanStatus"`,
      [
        text !== undefined ? text.trim() : null,
        completed !== undefined ? completed : null,
        priority || null,
        category || null,
        dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined, // Keep as-is if undefined
        subtasks ? JSON.stringify(subtasks) : null,
        notes !== undefined ? notes : null,
        tags || null,
        recurrence || null,
        kanbanStatus || null,
        id,
      ]
    );

    const task = updated.rows[0];
    res.json({
      ...task,
      userId: String(task.userId),
      dueDate: task.dueDate ? task.dueDate.toISOString().slice(0, 10) : null
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Internal server error updating task' });
  }
});

// DELETE /api/tasks/:id - Delete an individual task
router.delete('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    const checkOwnership = await query('SELECT user_id FROM tasks WHERE id = $1', [id]);
    if (checkOwnership.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    if (checkOwnership.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this task' });
    }

    await query('DELETE FROM tasks WHERE id = $1', [id]);
    res.json({ message: 'Task deleted successfully', id });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Internal server error deleting task' });
  }
});

// POST /api/tasks/bulk-delete - Delete multiple tasks
router.post('/bulk-delete', authenticateToken, async (req, res) => {
  const { ids } = req.body; // Array of IDs

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'Task IDs array required' });
  }

  try {
    await query(
      'DELETE FROM tasks WHERE user_id = $1 AND id = ANY($2::text[])',
      [req.user.id, ids]
    );
    res.json({ message: 'Tasks deleted successfully', ids });
  } catch (error) {
    console.error('Bulk delete tasks error:', error);
    res.status(500).json({ error: 'Internal server error during bulk delete' });
  }
});

// POST /api/tasks/bulk-complete - Complete multiple tasks
router.post('/bulk-complete', authenticateToken, async (req, res) => {
  const { ids } = req.body; // Array of IDs

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'Task IDs array required' });
  }

  try {
    await query(
      'UPDATE tasks SET completed = TRUE, kanban_status = \'done\' WHERE user_id = $1 AND id = ANY($2::text[])',
      [req.user.id, ids]
    );
    res.json({ message: 'Tasks completed successfully', ids });
  } catch (error) {
    console.error('Bulk complete tasks error:', error);
    res.status(500).json({ error: 'Internal server error during bulk complete' });
  }
});

export default router;
