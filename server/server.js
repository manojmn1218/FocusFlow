import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import taskRoutes from './routes/tasks.js';
import habitRoutes from './routes/habits.js';
import noteRoutes from './routes/notes.js';
import settingsRoutes from './routes/settings.js';

dotenv.config();
dotenv.config({ path: new URL('./.env', import.meta.url) });

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend clients (development: port 5173, production: custom domain or wildcards)
app.use(cors({
  origin: '*', // For portfolio, wildcard simplifies client deployments. Can specify domains in production.
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// API Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/settings', settingsRoutes);

// 404 Route handler
app.use((req, res, next) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Internal server error occurred' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 FocusFlow Backend API listening on port ${PORT}`);
  console.log(`👋 Health check available at http://127.0.0.1:${PORT}/health`);
});
