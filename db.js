import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const dbPath = process.env.DB_PATH || path.join(rootDir, 'internships.db');
const schemaPath = path.join(rootDir, 'schema.sql');

const db = new Database(dbPath);
db.pragma('foreign_keys = ON');
if (dbPath !== ':memory:') {
  db.pragma('journal_mode = WAL');
}

const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
db.exec(schemaSql);

export default db;
