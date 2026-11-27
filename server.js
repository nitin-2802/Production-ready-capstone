import app from './src/app.js';
import db from './src/db.js';
import { seedDatabase } from './seed.js';

// Auto-seed on cold start (useful for ephemeral filesystems on free cloud tiers)
const { count } = db.prepare('SELECT COUNT(*) AS count FROM internships').get();
if (count === 0) {
  const seeded = seedDatabase();
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'info',
      msg: `Auto-seeded ${seeded} internship records on startup.`,
    })
  );
}

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'info',
      msg: `Secure Internship Portal running on http://localhost:${PORT}`,
      port: Number(PORT),
      env: process.env.NODE_ENV || 'development',
    })
  );
});

function shutdown(signal) {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'info',
      msg: `Received ${signal}. Closing HTTP server and SQLite connection.`,
    })
  );
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
