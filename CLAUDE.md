# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

WordMashup is an AI-assisted English-learning platform: personal word notebook, Google Gemini-powered dictionary, grammar guide, Oxford 3000™ word tracker, and gamified quizzes. It's an npm workspaces monorepo with two packages: `backend` (Express/MongoDB API) and `frontend` (Next.js Pages Router app).

## Commands

Run from the repo root (workspaces):

- `npm run dev` — runs backend (nodemon) and frontend (next dev) concurrently
- `npm run dev:backend` / `npm run dev:frontend` — run one side only
- `npm run build` — builds backend (no-op) then frontend
- `npm run clean` — removes all `node_modules`, `backend/dist`, `frontend/.next`, `frontend/out`

Backend only (`backend/`):
- `npm run dev` — nodemon server.js (port from `PORT` env, default 3001)
- `npm start` — node server.js
- `npm run lint` — eslint

Frontend only (`frontend/`):
- `npm run dev` — next dev
- `npm run build` / `npm start` — production build/serve
- `npm run lint` — eslint

There is no test runner configured in either package — don't assume `npm test` exists.

Required env vars: `backend/.env` needs `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `PORT`; `frontend/.env.local` needs `NEXT_PUBLIC_BACKEND_URL` (defaults to `http://localhost:3001` if unset).

## Architecture

### Backend (`backend/`)

Classic layered Express app, CommonJS (`require`/`module.exports`), no TypeScript at runtime despite `@types/*` devDependencies and a `tsconfig`-flavored setup — `server.js` is the actual entry point, not compiled.

- `server.js` wires global middleware (cors, morgan, json body parser) and mounts one router per domain under `/api/*`: `auth`, `words`, `dictionary`, `oxford`, `grammar`, `quiz`, `phrases`. `/api/health` is defined inline.
- `routes/*Routes.js` → `controllers/*Controller.js` → `models/*.js` (Mongoose schemas) is the standard flow for every domain; there's no service layer in between.
- `middleware/authMiddleware.js` exports `authenticate`, which reads `Authorization: Bearer <token>`, verifies with `JWT_SECRET`, and sets `req.userId`/`req.user`. Every route except register/login/tester-login/health/global-grammar/global-quiz requires it — data is always scoped to `req.userId` (e.g. `Word.addedBy`).
- `config/db.js` connects Mongoose using `MONGODB_URI`; connection is awaited once in `server.js` at startup (not per-request).
- AI features (`dictionaryController.js`, Oxford AI summaries) call `@google/generative-ai` (`gemini-2.5-flash`) directly from the controller, requesting `responseMimeType: "application/json"` and parsing the raw text as JSON — there's no SDK-level schema validation, so a malformed Gemini response surfaces as a parse error caught and turned into a 500. Oxford AI summaries are cached in Mongo after first generation (`ai-summary` route) to avoid repeat Gemini calls.
- Request validation uses `zod` where present; it is not used uniformly across controllers.
- README.md documents the full REST API surface (routes, auth requirements, purpose) — treat it as the source of truth for endpoint contracts when adding/changing routes, and keep it updated since there's no OpenAPI spec.

### Frontend (`frontend/`)

Next.js 16 using the **Pages Router** (`src/pages/`), not the App Router — route files map directly to URLs (e.g. `src/pages/dashboard/grammar/[slug].tsx` → `/dashboard/grammar/:slug`).

- `src/lib/api.ts` is the single HTTP client: one `apiRequest<T>` helper (attaches JWT from `localStorage`, normalizes error messages) wrapped by domain-specific exports (`authApi`, `wordsApi`, `dictionaryApi`, `oxfordApi`, `grammarApi`, `quizApi`, `phraseApi`). Add new backend calls here rather than calling `fetch` directly from components.
- Auth state lives in `src/context/AuthContext.tsx` (`AuthProvider`/`useAuth`), backed by `localStorage` (`token`, `user`), not cookies. It decodes the JWT client-side to check expiry on load. `isTester` is derived by checking for the literal demo email `tester@gmail.com`; `isLoggedIn` is explicitly `false` for the tester account — components that gate real-user-only actions should check `isLoggedIn`, not just "has a user".
- Dashboard UI lives under `src/components/dashboard/**`, organized by feature (`Words/`, `Grammars/`, plus flat pages for Oxford/Phrases/Settings/Dictionary), with `layout/` holding the shared shell (`DashboardLayout`, `Header`, `Sidebar`). Game/quiz UI is similarly split under `src/components/game/**`, with quiz state/scoring logic factored into `useQuizLogic.ts` rather than the quiz components themselves.
- `src/pages/api/sitemap.ts` is a Next.js API route (not the Express backend) that serves the dynamic XML sitemap referenced in the README's SEO section.
- Theming is a custom `ThemeContext` (dark/light), not next-themes; dark-mode CSS state is also toggled via `document.documentElement` classes (see `AuthContext`'s `is-logged-in`/`not-logged-in` class toggling, used for CSS-only auth-state styling).

### Cross-cutting

- Frontend and backend are deployed/run independently; the frontend always talks to the backend over HTTP via `NEXT_PUBLIC_BACKEND_URL`, never through Next.js server-side code reaching into Mongo directly.
- CORS in `server.js` is currently permissive (the `origin` callback allows everything, with only an informational `localhost`/`127.0.0.1` check) — be aware of this if changing auth or cookie behavior.

## Development Rules

- Preserve existing architecture and coding conventions.
- Inspect only files relevant to the current task.
- Make minimal, focused changes.
- Do not refactor unrelated code.
- Reuse existing components, utilities, and API clients.
- Preserve existing UI design and dark/light theme support.
- Ensure responsive design on mobile and desktop.
- Preserve authentication, authorization, and tester restrictions.
- Do not install dependencies without approval.
- Do not read or expose .env files or secrets.
- Do not delete files without approval.
- Do not commit, push, or deploy without approval.
- Run relevant lint and build checks after implementation.
- Update README.md when API contracts change.
- Never add code comments (`//`, `/* */`, JSX `{/* */}`, JSDoc) when writing or editing code.

## Token Efficiency

- Keep responses concise and in Turkish.
- Avoid unnecessary explanations and repeated file reads.
- Do not scan the entire repository for small tasks.
- Avoid subagents unless necessary.
- Do not generate unnecessary documentation.

## Workflow

- For complex features, present a short implementation plan first.
- Wait for approval before implementing major changes.
- After implementation, summarize changed files and validation results.