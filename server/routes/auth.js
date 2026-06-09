import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'focusflow_super_secret_key_change_me';
const ADMIN_EMAIL = 'admin@todo.com';

// POST /api/auth/signup - Register user
router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  try {
    // Check if user already exists
    const checkUser = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const role = email.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'user';

    // Insert user
    const newUser = await query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, survey_completed`,
      [name, email.toLowerCase(), hashedPassword, role]
    );

    const user = newUser.rows[0];

    // Create default pomodoro settings for the user
    await query('INSERT INTO pomodoro_settings (user_id) VALUES ($1)', [user.id]);

    // Sign JWT
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
      expiresIn: '7d',
    });

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        id: String(user.id),
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.created_at,
        surveyCompleted: user.survey_completed,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error during registration' });
  }
});

// POST /api/auth/login - Log in user
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const userResult = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const user = userResult.rows[0];

    // Validate password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    // Sign JWT
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: String(user.id),
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.created_at,
        surveyCompleted: user.survey_completed,
        survey: user.survey,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// GET /api/auth/profile - Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const userResult = await query(
      'SELECT id, name, email, role, created_at, survey_completed, survey FROM users WHERE id = $1',
      [req.user.id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userResult.rows[0];
    res.json({
      id: String(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.created_at,
      surveyCompleted: user.survey_completed,
      survey: user.survey,
    });
  } catch (error) {
    console.error('Fetch profile error:', error);
    res.status(500).json({ error: 'Internal server error fetching profile' });
  }
});

// PUT /api/auth/profile - Update user name
router.put('/profile', authenticateToken, async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name cannot be empty' });
  }

  try {
    const updated = await query(
      'UPDATE users SET name = $1 WHERE id = $2 RETURNING id, name, email, role, created_at, survey_completed, survey',
      [name.trim(), req.user.id]
    );

    const user = updated.rows[0];
    res.json({
      id: String(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.created_at,
      surveyCompleted: user.survey_completed,
      survey: user.survey,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error updating profile' });
  }
});

// PUT /api/auth/survey - Submit onboarding survey
router.put('/survey', authenticateToken, async (req, res) => {
  const survey = req.body;

  try {
    const updated = await query(
      'UPDATE users SET survey = $1, survey_completed = TRUE WHERE id = $2 RETURNING id, name, email, role, created_at, survey_completed, survey',
      [JSON.stringify(survey), req.user.id]
    );

    const user = updated.rows[0];
    res.json({
      message: 'Survey submitted successfully',
      user: {
        id: String(user.id),
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.created_at,
        surveyCompleted: user.survey_completed,
        survey: user.survey,
      },
    });
  } catch (error) {
    console.error('Submit survey error:', error);
    res.status(500).json({ error: 'Internal server error saving survey details' });
  }
});

// PUT /api/auth/change-password - Change password
router.put('/change-password', authenticateToken, async (req, res) => {
  const { oldPw, newPw } = req.body;

  if (!oldPw || !newPw) {
    return res.status(400).json({ error: 'Current and new passwords are required' });
  }
  if (newPw.length < 4) {
    return res.status(400).json({ error: 'New password must be at least 4 characters long' });
  }

  try {
    const userResult = await query('SELECT password FROM users WHERE id = $1', [req.user.id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { password } = userResult.rows[0];

    // Verify current password
    const valid = await bcrypt.compare(oldPw, password);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedNew = await bcrypt.hash(newPw, 10);
    await query('UPDATE users SET password = $1 WHERE id = $2', [hashedNew, req.user.id]);

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Internal server error changing password' });
  }
});

// DELETE /api/auth/account - Delete user account
router.delete('/account', authenticateToken, async (req, res) => {
  try {
    await query('DELETE FROM users WHERE id = $1', [req.user.id]);
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Internal server error deleting account' });
  }
});

export default router;
