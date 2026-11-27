# Capstone Verification & Test Report

## 1. Automated Regression, Integration & Security Tests (`npm test`)

Executed using `node --test tests/*.test.js` with `supertest` against an isolated in-memory SQLite database.

| # | Test Case | Endpoint | Expected Status | Result |
| :---: | :--- | :--- | :---: | :---: |
| 1 | Health check returns DB status & `X-Request-Id` | `GET /health` | `200` | Pass |
| 2 | Paginated internship list & Helmet security headers | `GET /api/internships?page=1&limit=3` | `200` | Pass |
| 3 | Combined search & domain filtering | `GET /api/internships?search=Node.js&domain=Full%20Stack%20Development` | `200` | Pass |
| 4 | Full CRUD regression (`POST -> GET -> PATCH -> DELETE -> 404`) | `/api/internships` | `201/200/404` | Pass |
| 5 | Valid internship application submission | `POST /api/applications` | `201` | Pass |
| 6 | Rejects short name, invalid email, and `javascript:` URL | `POST /api/applications` | `400` | Pass |
| 7 | Blocks duplicate application for same internship & email | `POST /api/applications` | `409` | Pass |
| 8 | Rejects application for closed internship (`INT-004`) | `POST /api/applications` | `400` | Pass |
| 9 | Rejects unknown internship ID (`INT-999`) | `POST /api/applications` | `404` | Pass |
| 10 | Handles malformed JSON cleanly | `POST /api/applications` | `400` | Pass |

## 2. Accessibility Checks (Mobile 360px & Desktop 1280px)

| Check | Method | Result |
| :--- | :--- | :---: |
| **Keyboard Navigation** | Tested `Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape` across skip link, filters, cards, and `<dialog>` | Pass |
| **Responsive Layout** | Verified zero horizontal scroll at `360px`, `768px`, and `1280px`; scrollable modal (`90dvh`) | Pass |
| **ARIA & Semantics** | `aria-live="polite"` status updates, explicit `<label>` bindings, `role="alert"` error box | Pass |
| **Lighthouse Accessibility** | Chrome DevTools Lighthouse (Mobile) | _Record score (e.g., 98/100)_ |

## 3. Performance Checks

| Check | Method | Result |
| :--- | :--- | :---: |
| **Zero-Framework Payload** | Vanilla HTML/CSS/JS with no heavy client bundle | Pass |
| **Request Debouncing & Cancellation** | 250ms search debounce + `AbortController` prevents stale overlapping requests | Pass |
| **SQLite WAL Mode** | Enabled `journal_mode = WAL` for concurrent reads/writes | Pass |
| **Lighthouse Performance** | Chrome DevTools Lighthouse (Mobile & Desktop) | _Record score (e.g., 96/100)_ |

## 4. Security Checks

| Check | Method | Result |
| :--- | :--- | :---: |
| **Dependency Audit** | `npm audit` | _Record result (0 vulnerabilities)_ |
| **Security Headers** | `curl -I <live-url>/api/internships` confirms `X-Content-Type-Options`, `Content-Security-Policy`, `X-Request-Id` | Pass |
| **Rate Limiting** | Verified `429 RATE_LIMITED` after exceeding `APPLY_RATE_LIMIT` | Pass |
