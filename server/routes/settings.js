import express from 'express';
import { query } from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/settings/pomodoro - Fetch settings
router.get('/pomodoro', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT work_duration as "workDuration", short_break as "shortBreak", 
              long_break as "longBreak", long_break_interval as "longBreakInterval"
       FROM pomodoro_settings 
       WHERE user_id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      // Create defaults on-demand if missing (fallback safeguard)
      const insert = await query(
        `INSERT INTO pomodoro_settings (user_id) 
         VALUES ($1) 
         RETURNING work_duration as "workDuration", short_break as "shortBreak", 
                   long_break as "longBreak", long_break_interval as "longBreakInterval"`,
        [req.user.id]
      );
      return res.json(insert.rows[0]);
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Fetch settings error:', error);
    res.status(500).json({ error: 'Internal server error fetching settings' });
  }
});

// PUT /api/settings/pomodoro - Update settings
router.put('/pomodoro', authenticateToken, async (req, res) => {
  const { workDuration, shortBreak, longBreak, longBreakInterval } = req.body;

  try {
    const updated = await query(
      `INSERT INTO pomodoro_settings (user_id, work_duration, short_break, long_break, long_break_interval)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE 
       SET work_duration = COALESCE($2, pomodoro_settings.work_duration),
           short_break = COALESCE($3, pomodoro_settings.short_break),
           long_break = COALESCE($4, pomodoro_settings.long_break),
           long_break_interval = COALESCE($5, pomodoro_settings.long_break_interval)
       RETURNING work_duration as "workDuration", short_break as "shortBreak", 
                 long_break as "longBreak", long_break_interval as "longBreakInterval"`,
      [
        req.user.id,
        workDuration !== undefined ? parseInt(workDuration) : null,
        shortBreak !== undefined ? parseInt(shortBreak) : null,
        longBreak !== undefined ? parseInt(longBreak) : null,
        longBreakInterval !== undefined ? parseInt(longBreakInterval) : null,
      ]
    );

    res.json(updated.rows[0]);
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Internal server error updating settings' });
  }
});

export default router;
