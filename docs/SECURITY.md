# Security and release checks

## Session and data protection

The API creates a 256-bit random session identifier, stores only a SHA-256 digest in MongoDB and sends the identifier in an HTTP-only cookie scoped to /api. Hosted deployments set Secure. Sessions expire after 24 hours. Logout revokes the current session. A password change invalidates previous sessions through the account version.

Browser mutations require the application header. Keep the frontend and API on the same origin through the provided proxy. Do not enable broad credentialed CORS. API responses disable caching. Production secrets belong in the hosting provider, outside the repository. A public GitHub token is optional and must stay server-side.

The demo creates separate accounts with synthetic records. TTL cleanup is asynchronous. Run tests against disposable data only. Avoid adding personal information to screenshots or diagnostic logs.

## Verification

Run npm ci, npm run check, npm run test:browser and npm audit from the root. The API tests provision a temporary database. They check session lifecycle, account scoping, task links, timer concurrency, legacy dates and durations, report boundaries, input validation, GitHub caching and demo isolation. The browser suite checks navigation, task creation, timer recovery, export, viewport widths and sign-out.

Confirm the deployed API health endpoint, then use a private demo to check a task, timer and weekly report. Do not use real customer data for release checks. Review dependency alerts and rebuild after security updates.

## Operational limits

Rate limits use process-local counters. Add shared rate limiting before running multiple API instances. Protect the database with a scoped user, network restrictions and backups. Confirm backup restoration separately. Synthetic tests do not cover provider outages, production capacity, every browser or independent penetration testing. A clean dependency audit does not guarantee application security.
