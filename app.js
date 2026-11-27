import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import db from './db.js';
import internshipsRouter from './routes/internships.js';
import applicationsRouter from './routes/applications.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Trust first proxy when deployed behind Render/Railway/Nginx
app.set('trust proxy', 1);

// 1. Secure HTTP headers
app.use(helmet());

// 2. Strict CORS
const allowedOrigin = process.env.ALLOWED_ORIGIN || 'http://localhost:3000';
app.use(
  cors({
    origin: allowedOrigin,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  })
);

// 3. Body size limit to prevent payload flooding
app.use(express.json({ limit: '10kb' }));

// 4. Structured JSON request logging (excludes request bodies/PII)
app.use((req, res, next) => {
  const requestId = crypto.randomUUID();
  const start = Date.now();
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    const level =
      res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level,
        requestId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Date.now() - start,
      })
    );
  });

  next();
});

// 5. Health check endpoint (mounted before API rate limiters)
app.get('/health', (_req, res) => {
  try {
    db.prepare('SELECT 1').get();
    return res.status(200).json({
      status: 'ok',
      service: 'secure-internship-portal',
      db: 'connected',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return res.status(503).json({
      status: 'error',
      service: 'secure-internship-portal',
      db: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

// 6. Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.API_RATE_LIMIT || 100),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please try again later.',
    },
  },
});

const applyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.APPLY_RATE_LIMIT || 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many application attempts. Please wait before retrying.',
    },
  },
});

app.use('/api', apiLimiter);
app.use('/api/internships', internshipsRouter);
app.use('/api/applications', applyLimiter, applicationsRouter);

// API 404 fallback
app.use('/api', (_req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'API route not found.' },
  });
});

// Serve frontend static assets
app.use(express.static(path.join(__dirname, '..', 'public')));

// Global error handler
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds 10kb limit.',
      },
    });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON in request body.',
      },
    });
  }
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'error',
      msg: err.message || 'Unexpected server error',
    })
  );
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred.',
    },
  });
});

export default app;
