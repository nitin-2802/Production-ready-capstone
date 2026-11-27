# Secure Internship Portal (Production-Ready Capstone)

A full-stack internship portal unifying a responsive, accessible vanilla HTML/CSS/JavaScript frontend with a hardened Node.js, Express, and SQLite REST API.

## Submission Links
- **Live Application:** `https://<your-app>.onrender.com` *(replace after deploying)*
- **Health Check:** `https://<your-app>.onrender.com/health`
- **2-Minute Walkthrough Video:** `<paste-loom-or-youtube-link>`
- **Test & Verification Report:** [test/TEST_REPORT.md](./test/TEST_REPORT.md)
- **Security Checklist:** [SECURITY.md](./SECURITY.md)

---

## Architecture Overview

```text
Browser (Semantic HTML / Responsive CSS / Vanilla JS)
   │  fetch() + AbortController + 250ms search debounce
   ▼
Express Server (src/app.js)
   ├── Helmet (CSP & security headers)
   ├── Strict CORS + 10kb JSON body limit
   ├── Structured JSON Request Logger (X-Request-Id, latency, status)
   ├── GET /health (DB liveness check, bypasses API rate limiter)
   └── Rate Limiters (/api: 100/15m, /api/applications: 10/15m)
         │
         ▼
   Zod Validation (src/validation.js)
         │
         ▼
   SQLite (better-sqlite3, WAL mode, Prepared Statements, UNIQUE constraints)
```

## Key Engineering Decisions

| Area | Decision | Rationale |
| :--- | :--- | :--- |
| **Frontend Stack** | Vanilla HTML/CSS/JS + native `<dialog>` | Zero build overhead, fast first paint, built-in keyboard focus & Escape handling, and XSS-safe `textContent` rendering. |
| **Validation** | Shared rules on client + Zod on server | Instant inline feedback for users while enforcing strict server-side types, lengths, email format, and `http(s)` URL checks. |
| **Persistence** | SQLite (`better-sqlite3`) with WAL mode | Synchronous prepared statements eliminate SQL injection risks, and WAL mode supports smooth concurrent reads with zero external DB setup. |
| **Observability** | JSON request logs + `GET /health` | Machine-parseable logs with `X-Request-Id` trace latency and errors without logging PII; `/health` validates DB connectivity for cloud monitors. |
| **Deployment Resilience** | Cold-start auto-seeding + graceful shutdown | Automatically populates sample records if the DB is empty on ephemeral cloud storage and closes connections cleanly on `SIGTERM`. |

---

## Project Structure

```text
├── public/
│   ├── app.js          # API integration, debounced search, pagination, dual-validated form
│   ├── index.html      # Accessible semantic layout and <dialog> modal
│   └── styles.css      # Mobile-first responsive CSS with scrollable dialog
├── src/
│   ├── app.js          # Express app, Helmet, CORS, logger, /health, rate limiters
│   ├── db.js           # SQLite connection, WAL mode, schema initialization
│   ├── validation.js   # Zod schemas and error formatter
│   └── routes/
│       ├── applications.js
│       └── internships.js
├── test/
│   └── TEST_REPORT.md  # Automated + manual accessibility/performance/security evidence
├── tests/
│   └── api.test.js     # Automated node:test + supertest regression & security suite
├── .env.example
├── README.md
├── SECURITY.md
├── internships.json
├── package.json
├── render.yaml
├── schema.sql
├── seed.js
└── server.js           # Auto-seed startup and graceful shutdown
```

## Quick Start (Local)

```bash
cp .env.example .env
npm install
npm run seed
npm test
npm start
```

Open `http://localhost:3000` in your browser (or `http://localhost:3000/health` for the health endpoint).

## Deploying to Render (Free Tier)

1. Push this repository to GitHub.
2. In Render, click **New + -> Web Service** (or **Blueprint** using `render.yaml`).
3. Set Build Command to `npm install` and Start Command to `npm start`.
4. Add Environment Variable `ALLOWED_ORIGIN=https://<your-app>.onrender.com`.
5. Update the **Submission Links** section at the top of this `README.md`.

## API Endpoints

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service & SQLite health check | `200`, `503` |
| `GET` | `/api/internships` | List internships (`page`, `limit`, `search`, `domain`, `mode`, `open`) | `200`, `400` |
| `GET` | `/api/internships/:id` | Fetch a single internship by ID | `200`, `404` |
| `POST` | `/api/internships` | Create a new internship record | `201`, `400`, `409` |
| `PATCH` | `/api/internships/:id` | Partially update an internship | `200`, `400`, `404` |
| `DELETE` | `/api/internships/:id` | Delete an internship | `200`, `404` |
| `POST` | `/api/applications` | Submit a validated internship application | `201`, `400`, `404`, `409`, `429` |
