# 🔐 SAGC Vue — Authentication & Profile Management Frontend

A Vue 3 single-page application for user authentication and profile management: register, sign in (email/password or OAuth), view and edit a rich profile, change your password, and delete your account. It is the frontend half of a two-repository project and talks to a separate Laravel REST API over HTTP with Bearer-token authentication.

> **Backend API repository:** [sagc_api](https://github.com/Sami-Regragui-Work/sagc_api) (Laravel) — this frontend does nothing useful without it, so start the backend first (see [Getting Started](#getting-started)).

---

## 📋 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technologies Used](#technologies-used)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Backend Connection & Authentication Flow](#backend-connection--authentication-flow)
- [Pages / Routes](#pages--routes)
- [Verification](#verification)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Author](#author)
- [License](#license)

---

## <div id="overview">🎯 Overview</div>

SAGC Vue is the browser client for an **Authentication System and Profile Management** project. All data lives in the Laravel backend ([sagc_api](https://github.com/Sami-Regragui-Work/sagc_api)); this app only renders forms, holds the session token, and calls the API through a small service layer.

**Main objectives:**

- Provide email/password registration and login, plus "Continue with OAuth" OAuth sign-in.
- Protect the profile page behind a route guard so only authenticated users can reach it.
- Let users view and update their full profile (identity, contact, address, birthdate, bio, avatar URL).
- Let local (non-OAuth) users change their password, and any user log out or permanently delete their account.

---

## <div id="key-features">🛠 Key Features</div>

**1. Authentication**

- Register with username, email, password and password confirmation, with client-side validation (valid email, username ≥ 3 characters, password ≥ 8 characters, passwords must match) and flattened display of backend `422` validation errors.
- Sign in with email and password (email format validated client-side); backend and network error messages are shown in the form via one shared error helper (`src/services/errors.js`).
- "Continue with OAuth" button on both the login and register pages, redirecting to the backend's OAuth 2.0 endpoint.
- Session persistence: the token and user object are kept in a Pinia store and mirrored to `localStorage`, so a page reload keeps you signed in (a corrupted stored user object is discarded instead of crashing startup).
- A `401` response on any protected call clears the stored session and returns to `/login`; login/register failures stay on the form with their error message.
- Logout calls the API, then clears the local session and returns to `/login` (local cleanup happens even if the API call fails).

**2. Route Protection**

- `/me` (profile) is marked `meta: { requiresAuth: true }`; unauthenticated visitors are redirected to `/login`. `/login` and `/register` are guest-only: already-authenticated users are forwarded to `/me`.
- `/` redirects to `/login`, and any unknown path renders a styled 404 page.
- The router guard also handles the OAuth callback: it reads `token`/`user` query parameters returned by the backend (a token alone is enough — the profile page refetches the user), strips them from the URL with `history.replaceState`, and forwards to `/me`. An `error` parameter lands on `/login` with a failure message.

**3. Profile Management**

- On load, the profile page fetches the current user from the API and pre-fills the form; only a `401` clears the session and returns to `/login` — a network/server error is shown and the session is kept.
- Editable fields: username, email, first name, last name, phone, country, city, postal code, address, birthdate, bio, and avatar URL.
- Avatar preview with initials fallback; remote avatars are loaded through the backend's avatar-proxy endpoint.
- "Update Profile" stays disabled until something actually changed, and only the changed fields are sent (`PATCH` with a diff).
- Success and error feedback messages, with backend validation errors flattened into one line.

**4. Password & Account**

- Change-password form (current password, new password, confirmation) with explicit validation messages (matching passwords, ≥ 8 characters, different from the current password).
- Password change is disabled with an explanatory notice for OAuth accounts (`oauth_provider` set), since those users have no local password.
- Account deletion behind a confirmation modal warning that the action is permanent.

**5. UI / UX**

- Emerald/teal gradient theme, glassy cards, rounded inputs with focus rings, loading spinners on submit buttons and while the profile loads — all utility classes via Tailwind CSS loaded from CDN.
- One reusable `AuthForm` component (title, fields slot, footer slot, error banner, loading state) shared by the login and register views, and a shared `SocialAuth` component for the OAuth button.

---

## <div id="technologies-used">💻 Technologies Used</div>

Exact versions as declared in `package.json` (caret/tilde ranges are what the file specifies):

**Runtime dependencies**

| Package | Version | Role |
| --- | --- | --- |
| `vue` | `^3.2.13` | UI framework (Composition API, `<script setup>`) |
| `vue-router` | `^4.0.3` | Routing, history mode, navigation guard |
| `pinia` | `^2.1.4` | State management (auth store) |
| `axios` | `^1.14.0` | HTTP client for the Laravel API |
| `core-js` | `^3.8.3` | Polyfills via Babel preset |

**Dev dependencies / tooling**

| Package | Version | Role |
| --- | --- | --- |
| `@vue/cli-service` | `~5.0.0` | Vue CLI 5 build/dev tooling (webpack-based) |
| `@vue/cli-plugin-babel` | `^5.0.9` | Babel transpilation |
| `@vue/cli-plugin-router` | `~5.0.0` | Router scaffolding plugin |
| `@vue/cli-plugin-eslint` | `^5.0.9` | Lint integration |
| `vue-cli-plugin-pinia` | `~0.2.4` | Pinia scaffolding plugin |
| `@babel/core`, `@babel/eslint-parser` | `^7.12.16` | Transpiler / ESLint parser |
| `eslint` | `^7.32.0` | Linter (`plugin:vue/vue3-essential` + `eslint:recommended`) |
| `eslint-plugin-vue` | `^8.0.3` | Vue lint rules |

**Loaded outside npm**

- **Tailwind CSS 4 (browser build)** — loaded from the jsDelivr CDN (`@tailwindcss/browser@4`) in `public/index.html`; there is no Tailwind/PostCSS config or npm package in this repo.

> Note: this is a **Vue CLI** project, not Vite — the dev script is `npm run serve` (there is no `dev` or `preview` script), and environment variables use the `VUE_APP_` prefix.

---

## <div id="architecture">🏗 Architecture</div>

The app is a small layered SPA. `src/main.js` creates the app, installs Pinia and the router, and mounts on `#app`; `src/App.vue` is just a `<router-view />` shell.

- **Views** (`src/views/`) — one component per route, lazy-loaded via dynamic `import()` so each route is its own chunk: `auth/LoginView.vue`, `auth/RegisterView.vue`, `ProfileView.vue`, `NotFoundView.vue`. Views own their form state and call services; they contain no raw HTTP.
- **Components** (`src/components/`) — reusable building blocks: `AuthForm.vue` (form shell with `fields`/`footer` slots, error formatting, loading spinner) and `SocialAuth.vue` (OAuth sign-in link built from the API base URL).
- **Router** (`src/router/index.js`) — `createWebHistory` routing plus a global `beforeEach` guard that (1) completes the OAuth callback (`token`/`user`/`error` query params), (2) redirects unauthenticated users away from `requiresAuth` routes, and (3) forwards authenticated users away from guest-only routes.
- **Store** (`src/store/auth.js`) — a single Pinia `auth` store: state `token` + `user` (hydrated from `localStorage`), getters `isAuthenticated` and `username`, actions `setAuthData()` / `setUser()` / `clearAuth()` that keep state and `localStorage` in sync.
- **Services** (`src/services/`) — the API layer. `api.js` creates one shared Axios instance (base URL from env, `Accept: application/json`, request interceptor attaching `Authorization: Bearer <token>` from `localStorage`). `auth.js` wraps login/register/logout; `profile.js` wraps get/update profile, update password, and delete account; `errors.js` normalizes API/network errors into one readable message. A response interceptor turns a `401` on protected calls into a session clear + redirect to `/login`. Views and the store never call Axios directly.

Data flow for a typical action: **View → service → Axios instance (Bearer header added) → Laravel API → response stored via Pinia/`localStorage` → router navigation.**

---

## <div id="project-structure">📁 Project Structure</div>

```
📦 sagc_vue
├── public/
│   ├── favicon.ico
│   └── index.html              # HTML shell; loads Tailwind CSS 4 browser CDN
├── src/
│   ├── assets/
│   │   └── logo.png
│   ├── components/
│   │   ├── AuthForm.vue        # Reusable auth form shell (slots, error, loading)
│   │   └── SocialAuth.vue      # "Continue with OAuth" button
│   ├── router/
│   │   └── index.js            # Routes + auth guard + OAuth callback handling
│   ├── services/
│   │   ├── api.js              # Shared Axios instance + Bearer interceptor
│   │   ├── auth.js             # login / register / logout calls
│   │   ├── errors.js           # Shared API/network error messages
│   │   └── profile.js          # get / update profile, password, delete account
│   ├── store/
│   │   └── auth.js             # Pinia auth store (token + user, localStorage)
│   ├── views/
│   │   ├── auth/
│   │   │   ├── LoginView.vue
│   │   │   └── RegisterView.vue
│   │   ├── ProfileView.vue     # Profile edit, password change, delete account
│   │   └── NotFoundView.vue    # 404 page
│   ├── App.vue                 # Root component (<router-view />)
│   └── main.js                 # App bootstrap: Pinia + router + mount
├── .env.example                # VUE_APP_API_URL template (copy to .env)
├── .gitignore
├── babel.config.js
├── jsconfig.json               # "@/*" -> "src/*" path alias
├── package.json
├── package-lock.json
├── README.md
└── vue.config.js               # transpileDependencies: true
```

---

## <div id="getting-started">🚀 Getting Started</div>

### Prerequisites

- **Node.js + npm** — no version is pinned in `package.json` (no `engines` field); use a current Node.js LTS (18 or newer) with its bundled npm. Check with `node -v` and `npm -v`.
- **The backend running** — [sagc_api](https://github.com/Sami-Regragui-Work/sagc_api) (Laravel) must be up and reachable, by default at `http://localhost:8000`. Follow that repo's README for its setup (database, migrations, OAuth 2.0 credentials, CORS).
- **Git**, to clone both repositories.

### Startup order (important)

1. **Backend first** — start `sagc_api` so the API answers at `http://localhost:8000/api`.
2. **Frontend second** — start this app; it serves on `http://localhost:8080` by default and calls the backend from the browser.

If the backend is down, the pages still render but every login/register/profile request fails.

### 1. Clone

```bash
git clone https://github.com/Sami-Regragui-Work/sagc_vue.git
cd sagc_vue
```

(And, if you haven't yet, clone and start the backend from [sagc_api](https://github.com/Sami-Regragui-Work/sagc_api).)

### 2. Install dependencies

```bash
npm install
```

### 3. Configure the API URL

Copy the example env file and adjust if your backend runs elsewhere:

```bash
cp .env.example .env
```

`.env` contents (placeholder — point it at your own backend):

```env
VUE_APP_API_URL=http://localhost:8000/api
```

Notes:

- The variable **must** keep the `VUE_APP_` prefix, otherwise Vue CLI will not expose it to the browser code.
- If the variable is missing entirely, the code falls back to `http://localhost:8000/api` (hard-coded in `src/services/api.js` and `src/components/SocialAuth.vue`).
- Vue CLI reads env files at startup and bakes values into the bundle: **restart the dev server (or rebuild) after changing `.env`**.
- This value is a public URL, not a secret — but still keep real `.env` files out of git (`.env.local` / `.env.*.local` are already git-ignored).

### 4. Run in development (hot reload)

```bash
npm run serve
```

- Default URL: **http://localhost:8080** (Vue CLI default; if 8080 is taken it picks the next free port and prints the actual URL).
- To force a port: `npm run serve -- --port 5173` (then open `http://localhost:5173`).

### 5. Build for production

```bash
npm run build
```

Outputs a minified bundle to `dist/`. Remember the API URL is baked in at build time from `VUE_APP_API_URL`, so set it to the production API address **before** building.

### 6. Preview the production build

There is **no `preview` script** in this Vue CLI project. Serve the `dist/` folder with any static file server, for example:

```bash
npx serve dist
```

Then open the URL it prints. Because the router uses HTML5 history mode, the static host must fall back to `index.html` for unknown paths, otherwise refreshing on `/me` returns a 404 from the server.

### 7. Lint

```bash
npm run lint
```

Runs ESLint (Vue 3 essential + recommended rules) and auto-fixes what it can.

### Available scripts (from `package.json`)

| Command | What it does |
| --- | --- |
| `npm run serve` | Dev server with hot reload (default port 8080) |
| `npm run build` | Production build into `dist/` |
| `npm run lint` | Lint and auto-fix |

There is no `dev`, `preview`, or `test` script.

---

## <div id="backend-connection--authentication-flow">🔌 Backend Connection & Authentication Flow</div>

**Backend repository:** [sagc_api](https://github.com/Sami-Regragui-Work/sagc_api) (Laravel). The frontend expects its API under the `/api` prefix.

- **Base URL:** `process.env.VUE_APP_API_URL`, defaulting to `http://localhost:8000/api` (see `.env.example`).
- **HTTP client:** one shared Axios instance (`src/services/api.js`) with `Accept: application/json`. A request interceptor reads `token` from `localStorage` and adds `Authorization: Bearer <token>` to every request when present; a response interceptor clears the session and redirects to `/login` on a `401` from a protected call.
- **CORS / OAuth configuration** live on the backend side — the API must allow requests from the frontend origin (default `http://localhost:8080`) and its OAuth redirect must send users back to this app.

### Endpoints called by this frontend

| Method & path (relative to base URL) | Called from | Purpose |
| --- | --- | --- |
| `POST /login` | `services/auth.js` | Email/password login → returns `{ token, user }` |
| `POST /register` | `services/auth.js` | Registration → returns `{ token, user }` |
| `POST /logout` | `services/auth.js` | Invalidate the session server-side |
| `GET /me` | `services/profile.js` | Fetch current profile (`{ user }`) |
| `PATCH /me` | `services/profile.js` | Update profile (only changed fields are sent) |
| `PATCH /me/password` | `services/profile.js` | Change password (local accounts only) |
| `DELETE /me` | `services/profile.js` | Permanently delete the account |
| OAuth redirect endpoint | `components/SocialAuth.vue` (browser redirect) | Start OAuth 2.0 on the backend |
| `GET /avatar-proxy?url=…` | `views/ProfileView.vue` (image `src`) | Proxy remote avatar images |

### Auth flow

1. **Register / login:** the view posts credentials via `authService`; on success the returned `token` and `user` are saved with `authStore.setAuthData()`, which writes them to Pinia state and `localStorage` (`token`, `user` keys), then the router navigates to `/me`.
2. **Authenticated requests:** the Axios interceptor attaches the stored token as a Bearer header automatically.
3. **OAuth 2.0:** clicking "Continue with OAuth" sends the browser to `the backend OAuth redirect endpoint under `${VUE_APP_API_URL}``. After OAuth sign-in, the backend redirects back to this app with `?token=…&user=…` query parameters; the router guard parses them, stores the session, strips the parameters from the URL, and forwards to `/me`.
4. **Guards:** navigating to `/me` without a token redirects to `/login`; visiting `/login` or `/register` while authenticated forwards to `/me`. The guard only checks that a token exists locally — validity is enforced by the API, and a `401` from any protected call clears the session and returns to `/login`.
5. **Logout:** `POST /logout` is attempted, then local state/`localStorage` are cleared regardless of the result, and the user lands on `/login`.
6. **Delete account:** after confirmation in the modal, `DELETE /me` is called, the session is cleared, and the user is sent to `/login`.

---

## <div id="pages--routes">🧭 Pages / Routes</div>

| Route | Name | View | Access | Description |
| --- | --- | --- | --- | --- |
| `/` | — | — | Public | Redirects to `/login` |
| `/login` | `login` | `views/auth/LoginView.vue` | Guest only | Email/password sign-in + OAuth button; link to register |
| `/register` | `register` | `views/auth/RegisterView.vue` | Guest only | Sign-up form with client-side validation + OAuth button |
| `/me` | `Profile` | `views/ProfileView.vue` | **Authenticated** (`requiresAuth`) | Profile view/edit, password change, logout, delete account |
| `/:pathMatch(.*)*` | `NotFound` | `views/NotFoundView.vue` | Public | 404 page with a "Go Home" link |

All views are lazy-loaded (route-level code splitting), and routing uses HTML5 history mode (`createWebHistory`).

---

## <div id="verification">✅ Verification</div>

With the backend running on `http://localhost:8000` and `npm run serve` up:

1. Open `http://localhost:8080` — you should be redirected to `/login` and see the "Welcome Back" form with a "Continue with OAuth" button.
2. Go to `/register`, create an account (username ≥ 3 chars, password ≥ 8 chars) — you should land on `/me` with your profile pre-filled.
3. Edit a field (e.g. city) — "Update Profile" becomes enabled; save and confirm the success message. Reload the page: you stay signed in and the change persists (token in `localStorage`).
4. Try a wrong current password in the change-password form — an error message appears; then change it correctly and confirm the success message.
5. Log out — you return to `/login`; manually visiting `/me` now redirects back to `/login`. While signed in, visiting `/login` forwards you to `/me`.
6. Log in again with the new password to confirm the change took effect.
7. (If OAuth 2.0 is configured on the backend) Use "Continue with OAuth" — after consent you should return to the app and land on `/me`, with no `token` left visible in the URL, and the password section showing the "disabled for OAuth" notice.
8. Visit a nonsense URL such as `/does-not-exist` — the 404 page appears.
9. Run `npm run lint` (no errors) and `npm run build` (completes and produces `dist/`).

---

## <div id="testing">🧪 Testing</div>

There is **no automated test setup** in this repository: no test script in `package.json`, and no unit/e2e test files or test-runner configuration. Verification is currently manual (see above) plus `npm run lint`.

---

## <div id="troubleshooting">🛠 Troubleshooting</div>

- **Login/register fails immediately, network error in the console** — the backend isn't running or `VUE_APP_API_URL` points at the wrong place. Start [sagc_api](https://github.com/Sami-Regragui-Work/sagc_api) first and confirm `http://localhost:8000/api` answers; check `.env` and restart `npm run serve` after editing it.
- **CORS errors in the browser console** — the Laravel API must allow the frontend origin (`http://localhost:8080` by default, or whichever port Vue CLI actually picked). Fix this in the backend's CORS configuration, not here.
- **Port 8080 already in use** — Vue CLI automatically moves to the next free port and prints the real URL; use that URL (and make sure the backend CORS/OAuth settings allow that origin), or force one with `npm run serve -- --port <port>`.
- **Changed `.env` but nothing changed** — env values are read at startup and baked into the bundle. Restart the dev server; for production, rebuild with `npm run build`.
- **Stuck being redirected to `/login`, or profile won't load** — the stored token is missing/expired/invalid; a `401` clears the session automatically. Log in again. To reset manually, clear the `token` and `user` keys from `localStorage` in your browser dev tools.
- **OAuth button leads to an error page** — OAuth 2.0 is configured on the backend (client credentials and redirect URIs in `sagc_api`); check that side, and that the backend redirects back to this frontend's origin with the `token`/`user` parameters.
- **Refreshing on `/me` gives a server 404 in production** — history-mode routing needs an SPA fallback: configure your static host to serve `index.html` for unknown paths.
- **Avatar image doesn't load** — remote avatars go through `${VUE_APP_API_URL}/avatar-proxy`; make sure `VUE_APP_API_URL` is set (this URL is built from the env var directly) and the backend proxy endpoint is reachable.
- **Styles missing / unstyled page** — Tailwind is loaded from the jsDelivr CDN in `public/index.html`, so the browser needs internet access; check for blocked CDN requests.

---

## <div id="author">👤 Author</div>

**Sami Regragui**

- Frontend (this repo): [sagc_vue](https://github.com/Sami-Regragui-Work/sagc_vue)
- Backend API: [sagc_api](https://github.com/Sami-Regragui-Work/sagc_api)

---

## <div id="license">📄 License</div>

Educational and open for internal/professional/commercial adaptation with this README attached.

---

**Tech stack:** Vue 3 | Vue Router 4 | Pinia | Axios | Tailwind CSS 4 (CDN) | Vue CLI 5 — backed by the Laravel API in [sagc_api](https://github.com/Sami-Regragui-Work/sagc_api)
**Goal:** A clean, token-authenticated frontend for account registration, OAuth sign-in, and full profile management.
