import express from 'express';
import { query } from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/notes - Fetch all notes for active user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const notesResult = await query(
      `SELECT id, title, body, color, pinned, created_at as "createdAt", updated_at as "updatedAt", user_id as "userId"
       FROM notes 
       WHERE user_id = $1
       ORDER BY pinned DESC, updated_at DESC`,
      [req.user.id]
    );

    const formatted = notesResult.rows.map((n) => ({
      ...n,
      userId: String(n.userId)
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Fetch notes error:', error);
    res.status(500).json({ error: 'Internal server error fetching notes' });
  }
});

// POST /api/notes - Create a note
router.post('/', authenticateToken, async (req, res) => {
  const { id, title, body, color, pinned } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Note title is required' });
  }

  const noteId = id || (Date.now().toString(36) + Math.random().toString(36).slice(2));

  try {
    const result = await query(
      `INSERT INTO notes (id, user_id, title, body, color, pinned)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, title, body, color, pinned, created_at as "createdAt", updated_at as "updatedAt", user_id as "userId"`,
      [
        noteId,
        req.user.id,
        title.trim(),
        body || '',
        color || 'default',
        pinned || false,
      ]
    );

    const note = result.rows[0];
    res.status(201).json({
      ...note,
      userId: String(note.userId)
    });
  } catch (error) {
    console.error('Create note error:', error);
    res.status(500).json({ error: 'Internal server error creating note' });
  }
});

// PUT /api/notes/:id - Update an individual note
router.put('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { title, body, color, pinned } = req.body;

  try {
    // Verify ownership
    const checkOwnership = await query('SELECT user_id FROM notes WHERE id = $1', [id]);
    if (checkOwnership.rows.length === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }
    if (checkOwnership.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to edit this note' });
    }

    const updated = await query(
      `UPDATE notes
       SET title = COALESCE($1, title),
           body = COALESCE($2, body),
           color = COALESCE($3, color),
           pinned = COALESCE($4, pinned),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, title, body, color, pinned, created_at as "createdAt", updated_at as "updatedAt", user_id as "userId"`,
      [
        title ? title.trim() : null,
        body !== undefined ? body : null,
        color || null,
        pinned !== undefined ? pinned : null,
        id,
      ]
    );

    const note = updated.rows[0];
    res.json({
      ...note,
      userId: String(note.userId)
    });
  } catch (error) {
    console.error('Update note error:', error);
    res.status(500).json({ error: 'Internal server error updating note' });
  }
});

// DELETE /api/notes/:id - Delete an individual note
router.delete('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    const checkOwnership = await query('SELECT user_id FROM notes WHERE id = $1', [id]);
    if (checkOwnership.rows.length === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }
    if (checkOwnership.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this note' });
    }

    await query('DELETE FROM notes WHERE id = $1', [id]);
    res.json({ message: 'Note deleted successfully', id });
  } catch (error) {
    console.error('Delete note error:', error);
    res.status(500).json({ error: 'Internal server error deleting note' });
  }
});

export default router;
