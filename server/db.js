import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();
dotenv.config({ path: new URL('./.env', import.meta.url) });

const { Pool } = pg;

// Use DATABASE_URL from environment variable
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('WARNING: DATABASE_URL env variable is not set. Database connections will fail.');
}

const isProduction = process.env.NODE_ENV === 'production';

export const pool = new Pool({
  connectionString,
  ssl: connectionString && (connectionString.includes('localhost') || connectionString.includes('127.0.0.1'))
    ? false
    : { rejectUnauthorized: false } // Required for cloud databases (Neon, Render, Supabase)
});

// Helper for raw queries
export const query = (text, params) => pool.query(text, params);
