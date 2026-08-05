import fs from 'fs';
import { pool } from './db.js';

async function initDb() {
  try {
    const schemaPath = new URL('./schema.sql', import.meta.url);
    const schema = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(schema);
    console.log('✅ Database schema applied successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error applying schema:', err);
    process.exit(1);
  }
}

initDb();
