import express from 'express';
import { query } from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/habits - Retrieve habits for active user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const habitsResult = await query(
      `SELECT id, name, emoji, color, completed_dates as "completedDates", created_at as "createdAt", user_id as "userId"
       FROM habits 
       WHERE user_id = $1`,
      [req.user.id]
    );

    const formatted = habitsResult.rows.map((h) => ({
      ...h,
      userId: String(h.userId)
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Fetch habits error:', error);
    res.status(500).json({ error: 'Internal server error fetching habits' });
  }
});

// POST /api/habits - Create a habit
router.post('/', authenticateToken, async (req, res) => {
  const { id, name, emoji, color, completedDates } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Habit name is required' });
  }
  if (!emoji || !color) {
    return res.status(400).json({ error: 'Emoji and color are required' });
  }

  const habitId = id || (Date.now().toString(36) + Math.random().toString(36).slice(2));

  try {
    const result = await query(
      `INSERT INTO habits (id, user_id, name, emoji, color, completed_dates)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, emoji, color, completed_dates as "completedDates", created_at as "createdAt", user_id as "userId"`,
      [
        habitId,
        req.user.id,
        name.trim(),
        emoji,
        color,
        completedDates || [],
      ]
    );

    const habit = result.rows[0];
    res.status(201).json({
      ...habit,
      userId: String(habit.userId)
    });
  } catch (error) {
    console.error('Create habit error:', error);
    res.status(500).json({ error: 'Internal server error creating habit' });
  }
});

// PUT /api/habits/:id - Update habit details or completion date list
router.put('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { name, emoji, color, completedDates } = req.body;

  try {
    // Verify ownership
    const checkOwnership = await query('SELECT user_id FROM habits WHERE id = $1', [id]);
    if (checkOwnership.rows.length === 0) {
      return res.status(404).json({ error: 'Habit not found' });
    }
    if (checkOwnership.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to edit this habit' });
    }

    const updated = await query(
      `UPDATE habits
       SET name = COALESCE($1, name),
           emoji = COALESCE($2, emoji),
           color = COALESCE($3, color),
           completed_dates = COALESCE($4, completed_dates)
       WHERE id = $5
       RETURNING id, name, emoji, color, completed_dates as "completedDates", created_at as "createdAt", user_id as "userId"`,
      [
        name ? name.trim() : null,
        emoji || null,
        color || null,
        completedDates || null,
        id,
      ]
    );

    const habit = updated.rows[0];
    res.json({
      ...habit,
      userId: String(habit.userId)
    });
  } catch (error) {
    console.error('Update habit error:', error);
    res.status(500).json({ error: 'Internal server error updating habit' });
  }
});

// DELETE /api/habits/:id - Delete a habit
router.delete('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    const checkOwnership = await query('SELECT user_id FROM habits WHERE id = $1', [id]);
    if (checkOwnership.rows.length === 0) {
      return res.status(404).json({ error: 'Habit not found' });
    }
    if (checkOwnership.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this habit' });
    }

    await query('DELETE FROM habits WHERE id = $1', [id]);
    res.json({ message: 'Habit deleted successfully', id });
  } catch (error) {
    console.error('Delete habit error:', error);
    res.status(500).json({ error: 'Internal server error deleting habit' });
  }
});

export default router;
