# 📚 BookNest — Institutional Library Discovery & Reservation Platform

> A modern, full-stack web application for real-time physical book discovery, race-condition-free reservations, and automated FIFO waitlist queues — built in **pure JavaScript (React 18 + Hono on Cloudflare Workers + D1 SQLite)** and deployed at the edge.

**Live Production URL:** <https://booknest.orbitstack.workers.dev>

---

## 🌟 Key Features

1. **Catalog Search & Real-Time Availability:**
   - Multi-facet search by title, author, ISBN, or subject.
   - Live physical copy inventory indicators (`Available on Shelf`, `Reserved`, `Checked Out`, `Maintenance`).
   - Shelf-level location breakdown (e.g., `Floor 2, Shelf CS-12`).
   - Earliest estimated availability calculation for checked-out books.

2. **Atomic Reservation Engine (Anti-Race Condition):**
   - Title-level reservation automatically secures the next available physical copy.
   - Optimistic locking (`version` column check) + atomic `db.batch()` transactions in Cloudflare D1 prevent double-booking under concurrent requests.
   - Configurable 48-hour pickup window SLA with Digital Pickup Pass.

3. **Automated FIFO Waitlist Queue:**
   - One-click waitlist joining when all physical copies of a title are checked out.
   - Automatic cascade: When a copy is checked in at the desk (or a hold expires), Candidate #1 is automatically offered the book with a 24-hour claim window.
   - In-app notifications alert students the instant a returned copy is waiting for them.

4. **Circulation Desk (Staff Portal):**
   - Rapid barcode / reservation ID lookup for physical desk handling.
   - One-click **Issue to Student** and **Walk-In Direct Issue** flows.
   - One-click **Process Return** (checks in copy and triggers automated waitlist promotion).
   - Live active holds, active loans, and copy status management.

5. **Institutional Governance (Admin Console):**
   - Configurable pickup reservation duration (default 48h), waitlist claim window (default 24h), and max active reservations per student (default 3).
   - System health metrics and manual reservation-expiry sweeper trigger (`POST /api/admin/sweep`).

---

## 🏗️ Architecture & Technology Stack

BookNest runs as a **single unified Cloudflare Worker** serving both the React SPA and the REST API from the same origin (zero CORS overhead, 1 ms cold start):

```text
BookNest/
├── client/                 # React 18 + Vite + Tailwind CSS + Lucide Icons
│   └── dist/               # Built SPA served via Cloudflare Workers Static Assets
├── worker/                 # Cloudflare Worker (JavaScript ES Modules)
│   ├── migrations/         # D1 SQLite schema (0001_schema.sql) & seed (0002_seed.sql)
│   ├── src/
│   │   ├── index.js        # Hono API entrypoint + scheduled() Cron Trigger
│   │   ├── middleware/     # JWT auth & role guards
│   │   ├── routes/         # auth, books, reservations, waitlist, desk, admin
│   │   ├── services/       # Atomic reservation, waitlist cascade, expiry sweeper
│   │   └── utils/          # WebCrypto PBKDF2-SHA256 hashing & JWT helpers
│   └── wrangler.jsonc      # D1 binding (DB), Static Assets (ASSETS), Cron (*/5 * * * *)
└── package.json            # Root scripts (dev, build, deploy, db migrations)
```

- **Frontend:** React 18 (Vite + JSX + Tailwind CSS) via Cloudflare Workers Static Assets (`single-page-application` fallback)
- **Backend API:** Hono on Cloudflare Workers (JavaScript ES Modules)
- **Database:** Cloudflare D1 (SQLite) with optimistic locking & `db.batch()` transactions
- **Auth & Security:** WebCrypto `PBKDF2-SHA256` password hashing + `HS256` JWTs
- **Background Worker:** Cloudflare Cron Trigger (`*/5 * * * *`) sweeping expired pickup holds & waitlist offers

---

## 🚀 Quick Start (100% Local — No Cloudflare Account Needed)

You do **not** need a Cloudflare account, API keys, or `.env` files to run BookNest locally. `npm run dev:worker` runs an offline local server and local SQLite database right on your machine.

### 1. Install Dependencies & Seed Local Database (First Time Only)

```bash
npm --prefix client install
npm --prefix worker install
npm run db:migrate:local
```

### 2. Run & Test Locally

**Option A — Simplest (1 Terminal, Full App on `http://localhost:8787`):**

```bash
npm run build
npm run dev:worker
```

Open **`http://localhost:8787`** in your browser.

**Option B — With React Hot-Reload While Coding (2 Terminals):**

- **Terminal 1 (API + Local DB on `8787`):**

  ```bash
  npm run dev:worker
  ```

- **Terminal 2 (Vite UI on `5173`):**

  ```bash
  npm run dev:client
  ```

Open **`http://localhost:5173`** in your browser.

---

## ☁️ Production Deployment (Cloudflare)

1. Authenticate Wrangler:

   ```bash
   npx wrangler login
   ```

2. Set your JWT signing secret (first-time setup):

   ```bash
   cd worker && npx wrangler secret put JWT_SECRET
   ```

3. Apply D1 migrations remotely & deploy:

   ```bash
   npm run db:migrate:remote
   npm run deploy
   ```

---

## 👥 Demo Personas

Use the login screen or quick persona switcher to test each role:

- **Alex Rivera (Student):** `student@booknest.edu` / `student123`
- **Maria Chen (Student):** `maria@booknest.edu` / `student123`
- **Dr. Eleanor Vance (Librarian):** `librarian@booknest.edu` / `lib123`
- **Chief Systems Admin (Admin):** `admin@booknest.edu` / `admin123`
