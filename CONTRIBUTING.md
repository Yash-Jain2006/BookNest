# Contributing to BookNest

Welcome to **BookNest**! We're glad you're here. Whether you're participating in **Elite Coders Winter of Code 2027 (`woc-2027`)** or contributing independently, this guide walks you through everything you need to go from zero to a merged Pull Request.

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md) before participating in issues, discussions, or pull requests.

---

## Table of Contents

- [Before You Start (Issue-First Policy)](#before-you-start-issue-first-policy)
- [Tech Stack & Project Structure](#tech-stack--project-structure)
- [Local Development Setup](#local-development-setup)
- [Git Workflow & Branching](#git-workflow--branching)
- [Commit & Code Guidelines](#commit--code-guidelines)
- [Pull Request Process](#pull-request-process)
- [Where to Contribute](#where-to-contribute)
- [Maintainer & Support](#maintainer--support)

---

## Before You Start (Issue-First Policy)

To prevent duplicate work and wasted effort:

1. **Browse existing [Issues](https://github.com/Yash-Jain2006/BookNest/issues)** — look for `woc-2027`, `good first issue`, or `help wanted` labels.
2. **Request assignment first** — comment on the issue you want to work on and wait for a maintainer/mentor to assign it to you before writing code.
3. **Found a bug or have a new idea?** Open a new issue with clear reproduction steps (or a concise feature proposal) and wait for confirmation before starting implementation.
4. **One issue = one branch = one PR.** Keep your changes focused on the assigned scope.

---

## Tech Stack & Project Structure

BookNest is a full-stack **JavaScript** monorepo (no TypeScript) running on **Cloudflare Workers + D1**:

```text
BookNest/
├── client/                  # React 18 + Vite + Tailwind CSS + Lucide Icons (Port 5173)
├── worker/                  # Cloudflare Worker (Hono + WebCrypto + Cron Triggers, Port 8787)
│   ├── migrations/          # Cloudflare D1 (SQLite) schema and seed migrations
│   └── wrangler.jsonc       # Worker, D1, Static Assets, and Cron configuration
├── package.json             # Root helper scripts
└── README.md
```

---

## Local Development Setup

You do **not** need a Cloudflare account, API keys, or `.env` files to develop or test locally. `npm run dev:worker` runs a local server and local SQLite database right on your machine.

### Prerequisites

- **Node.js** v20+ (LTS recommended) and **npm**
- **Git**

### 1. Fork & Clone the Repository

Click **Fork** in the top-right corner of [Yash-Jain2006/BookNest](https://github.com/Yash-Jain2006/BookNest), then clone your fork:

```bash
git clone https://github.com/<your-username>/BookNest.git
cd BookNest
```

Add the original repository as `upstream` so you can stay synced:

```bash
git remote add upstream https://github.com/Yash-Jain2006/BookNest.git
```

### 2. Install Dependencies & Seed Local Database (First Time Only)

```bash
npm --prefix client install
npm --prefix worker install
npm run db:migrate:local
```

### 3. Run & Test Locally

**Option A — Simplest Way to Test (1 Terminal, `http://localhost:8787`):**

```bash
npm run build
npm run dev:worker
```

Open **`http://localhost:8787`** in your browser.

**Option B — React Hot-Reload While Coding (2 Terminals, `http://localhost:5173`):**

- **Terminal 1 — Backend API & Local DB (`http://localhost:8787`):**

  ```bash
  npm run dev:worker
  ```

- **Terminal 2 — Vite React UI (`http://localhost:5173`):**

  ```bash
  npm run dev:client
  ```

Open **`http://localhost:5173`** in your browser to test Student, Librarian, and Admin workflows.

---

## Git Workflow & Branching

**Never push directly to `main`.** Always sync your fork before starting a new task:

```bash
# 1. Sync your local main with upstream
git checkout main
git fetch upstream
git merge upstream/main
git push origin main

# 2. Create a dedicated branch for your issue
git checkout -b fix/issue-12-pickup-timer
```

Use clear branch prefixes:

- `feat/<short-description>` — new features
- `fix/<short-description>` — bug fixes
- `docs/<short-description>` — documentation updates
- `refactor/<short-description>` — code improvements without behavior changes

---

## Commit & Code Guidelines

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat: add CSV export to circulation desk`
- `fix: prevent negative copy count on concurrent cancel`
- `docs: update D1 migration instructions`

### Code Standards

- **Stay in JavaScript:** Keep `worker/` in ES Modules (`.js`) and `client/` in React JSX (`.jsx` / `.js`). Do not introduce TypeScript unless an issue explicitly requests it.
- **Workers Runtime Compatibility:** Do not import Node-only APIs (`fs`, `node-cron`, `bcryptjs`, `jsonwebtoken`) in `worker/`. Use Web Standards (`crypto.subtle`, `crypto.randomUUID()`, `fetch`) and D1 bindings (`c.env.DB`).
- **Verify Before Pushing:** Run `npm run build` from the root to ensure Vite builds cleanly, and test your endpoints against `npm run dev:worker`.
- **Keep the Repo Clean:** Never commit `.env`, `.dev.vars`, `.wrangler/`, `node_modules/`, or `client/dist/`.

---

## Pull Request Process

1. Push your branch to your fork:

   ```bash
   git push origin <your-branch-name>
   ```

2. Open a **Pull Request** against `Yash-Jain2006/BookNest` (`main` branch).
3. In your PR description, include:
   - **Linked Issue:** `Closes #<issue_number>`
   - **Summary of Changes:** What changed and why
   - **Verification:** How you tested it (plus **screenshots or screen recordings** for any UI changes)
4. Respond promptly to mentor/maintainer review comments. Once approved and merged, you can delete your feature branch.

---

## Where to Contribute

- **Frontend (`client/`):** Responsive UI, accessibility, catalog filtering, circulation desk UX, error/loading states
- **Backend (`worker/src/`):** Hono REST API validation, optimistic locking & waitlist edge cases, Cron Trigger sweeper
- **Database (`worker/migrations/`):** D1 SQLite schema constraints, indexes, seed data improvements
- **Documentation & Testing:** API docs, setup troubleshooting, functional/non-functional tests

---

## Maintainer & Support

**Project Admin:** Yash Jain  
**GitHub:** [@Yash-Jain2006](https://github.com/Yash-Jain2006)  
**Email:** [06jainyash@gmail.com](mailto:06jainyash@gmail.com)

If you get stuck during setup or have questions about an issue, comment directly on the GitHub issue so mentors and fellow contributors can help!
