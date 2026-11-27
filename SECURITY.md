# Security Checklist

This checklist summarizes the security controls implemented across the frontend, Express API, and SQLite database.

| Control | Implementation | Threat Mitigated | Status |
| :--- | :--- | :--- | :---: |
| **Parameterized Queries** | All `better-sqlite3` queries use prepared statements (`?` / `@param`) | SQL Injection (SQLi) | Verified |
| **Server-Side Validation** | Zod schemas enforce types, string lengths, email format, and `http(s)` URLs | Malformed payloads, stored XSS via `javascript:` URLs | Verified |
| **Client-Side Validation** | Mirrors server rules with inline field errors before submission | Accidental bad requests & poor UX | Verified |
| **Rate Limiting** | `express-rate-limit` (100 req / 15 min on `/api`, 10 req / 15 min on `/api/applications`) | Brute-force, spam submissions, DoS | Verified |
| **Secure HTTP Headers** | `helmet()` middleware sets CSP, `X-Content-Type-Options`, `X-Frame-Options`, etc. | Clickjacking, MIME sniffing, XSS | Verified |
| **Strict CORS** | `cors({ origin: ALLOWED_ORIGIN })` restricts cross-origin access | Unauthorized cross-origin API calls | Verified |
| **Payload Size Limit** | `express.json({ limit: '10kb' })` with `413` error handling | Memory exhaustion / payload flooding | Verified |
| **Duplicate Prevention** | SQLite `UNIQUE (internship_id, applicant_email)` constraint returning `409` | Duplicate spam applications | Verified |
| **Safe DOM Rendering** | Frontend uses `textContent` and `createElement` instead of `innerHTML` | Reflected & DOM-based XSS | Verified |
| **PII-Safe Logging** | Structured JSON logs record method, path, status, latency, and `X-Request-Id` without request bodies | Sensitive data exposure in logs | Verified |
