import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db from './src/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedFile = path.join(__dirname, 'internships.json');

export function seedDatabase() {
  const { internships } = JSON.parse(fs.readFileSync(seedFile, 'utf-8'));

  const insert = db.prepare(`
    INSERT OR REPLACE INTO internships
      (id, title, domain, mode, location, duration_weeks, skills, openings, applications_open)
    VALUES
      (@id, @title, @domain, @mode, @location, @duration_weeks, @skills, @openings, @applications_open)
  `);

  const seedAll = db.transaction((records) => {
    for (const item of records) {
      insert.run({
        ...item,
        skills: JSON.stringify(item.skills ?? []),
        applications_open: item.applications_open ? 1 : 0,
      });
    }
  });

  seedAll(internships);
  return internships.length;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const count = seedDatabase();
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'info',
      msg: `Seeded ${count} internship records into SQLite.`,
    })
  );
}
