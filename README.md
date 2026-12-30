# DevTrack

Track a coding session against a task, attach the commit or pull request, and export a weekly progress report with links to the work.

[Open DevTrack](https://dev-track-project.vercel.app/) · [Security and release checks](docs/SECURITY.md)

**Next.js 16 · Lenis · React 19 · Express · MongoDB · Node.js · Tailwind CSS · Recharts**

![Analytics with a 13-week focus heatmap and a weekly Markdown report](docs/analytics.png)

## Quick demo

With Node.js 24 installed, run the following from the repository root.

```sh
npm ci
npm run demo
```

Open [the local demo](http://127.0.0.1:5050/login) and choose **Try a private demo**. The first run downloads a MongoDB binary. This preview binds to localhost and removes its temporary database on shutdown. Use the setup below for persistent accounts.

## Persistent local setup

Use Node.js 24 and npm with MongoDB running locally, or use the Docker option below. Run these commands in the project root.

```sh
npm ci
npm run setup
npm run dev
```

Open [DevTrack](http://localhost:5173/login) and choose **Try a private demo**. Each visit through that button creates an isolated workspace with synthetic tasks and sessions. Demo sessions expire after 24 hours. MongoDB removes expired records asynchronously through TTL indexes. Use a normal account for work you want to keep.

1. In **Tasks**, create a task. Paste a GitHub commit or pull request URL if you have one.
2. In **Timer**, select that task and start tracking. Refresh the browser and stop the timer.
3. Return to **Tasks** and mark the task done.
4. In **Analytics**, choose a week and download the Markdown report. Use the heatmap to inspect individual days.
5. In **GitHub Stats**, search for a public username. Results are cached for an hour. A failed refresh can return a labeled saved snapshot.

![Dashboard with task totals, a time chart and recent work](docs/dashboard.png)

## Configuration

`npm run setup` creates a private `backend/.env` from the example. It leaves an existing file alone. No cloud account or GitHub token is needed for the core features.

| Variable | Purpose |
| --- | --- |
| MONGO_URI | Defaults in the example to mongodb://127.0.0.1:27017/devtrack. For a managed database set the URI privately. |
| PORT | Express port, default 5000. Keep this port for the built-in Next.js development proxy. |
| GITHUB_TOKEN | Optional server-only token for public GitHub API requests. Do not grant private repository access. |
| CLIENT_ORIGIN | Optional exact origin for a separately hosted frontend. The bundled app uses the same origin. |
| TRUST_PROXY_HOPS | Keep 0 unless exactly one trusted reverse proxy controls access to the app. |

## Run with Docker

With Docker Compose and Node installed, run `npm run setup` followed by `docker compose up --build`. The web app is available at [localhost on port 5000](http://localhost:5000). MongoDB uses a named volume and has no published port. Use `docker compose down` to stop the stack. The Compose file is for local use.

## How it works

- Next.js exports the pages and loads routes on demand. Lenis smooths wheel scrolling, respects reduced motion and drives a compact sticky navigation bar. Next.js proxies /api during development. Express can serve the static export alongside the API.
- Each task and timer belongs to the authenticated user. GitHub evidence links are validated for URL format. The app does not verify authorship or repository access.
- A MongoDB partial unique index allows one running timer per account. Stopping uses a conditional update tied to the session ID. The browser recovers elapsed time from the server on reload, focus and periodic synchronization.
- Analytics aggregate task events and completed sessions in four database operations for both 7 and 30 days. Sessions spanning midnight contribute only their overlapping time to each UTC day. The activity heatmap covers the most recent 91 days.
- Weekly reports start Monday UTC. They refresh on opening Analytics, on window focus and every five minutes while open. Reports are calculated from current records. Reopened or deleted tasks leave the report. There is no background email service or immutable historical archive.
- GitHub Stats reads public profile information and up to ten recently updated repositories. The heatmap measures recorded coding time, not GitHub contributions.

### Existing database

Back up an existing database before migrating. The server initializes indexes before listening. If older data contains multiple running sessions per user, review the sessions and resolve duplicates before creating the unique index. The application never deletes duplicates at startup. Older done tasks without completedAt require a verified completion date to appear in reports.

## Tests

| Command | Coverage |
| --- | --- |
| `npm run lint` | React and hooks linting |
| `npm test` | API integration tests with an isolated MongoDB process |
| `npm run check` | Lint, API tests and production build |
| `npm run test:browser` | Production UI flow, report download and mobile widths. Run after build with Google Chrome installed. |
| `npm audit` | Dependency advisory check |

The first test run downloads a MongoDB binary. To use an existing local binary, set MONGOMS_SYSTEM_BINARY to its full path and MONGOMS_VERSION to its version. The tests use disposable databases. GitHub responses in the cache test are simulated. Set UPDATE_SCREENSHOTS=1 to refresh both README screenshots during the browser test.

## Deployment

Run `npm ci` and `npm run build` in the build stage, including development dependencies. Start with `npm start` or build the included Dockerfile. Set production secrets in the host environment, use a private authenticated MongoDB deployment and terminate HTTPS at the host. Check `GET /api/health` for database readiness.

GitHub Actions runs checks on pushes and pull requests, builds the Docker image and retains a client build artifact. The hosting services use their own Git integrations.

### Hosted setup

- Vercel uses the frontend directory. Its vercel.json selects the static Next.js output in out and forwards /api requests to the Render service using same-origin paths. The previous VITE_API_URL variable is unused.
- Render runs backend/server.js with MONGO_URI. Use Node 24 and the repository lockfile. The API provides /api/health for readiness checks. When deploying behind a different reverse proxy, verify the trust settings before accepting traffic.
- Existing users sign in again after the move to cookie sessions. Existing timer records are read using the interval between their timestamps without rewriting the data. New passwords need at least 10 characters and at most 72 UTF-8 bytes.
- Check production readiness and run the demo workflow after a release. If the API is unavailable, inspect the Render deployment before routing users to the new frontend.

## Repository guide

- [Client pages](frontend/src/pages) and [report controls](frontend/src/components/Progress.jsx)
- [API routes](backend/routes), [models](backend/models) and [aggregation logic](backend/metrics.js)
- [API tests](backend/tests/api.test.js) and [browser test](backend/tests/browser.cjs)
- [GitHub workflow](.github/workflows/ci.yml)
