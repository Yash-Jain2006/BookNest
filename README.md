# 📚 BookNest — Institutional Library Discovery & Reservation Platform

> A modern, responsive web application for real-time physical book discovery, race-condition-free reservations, and automated FIFO waitlist queues — built in **pure JavaScript (React.js + Node.js/Express)** and designed to run on a **100% free-tier stack with Supabase**.

---

## 🌟 Key Features

1. **Catalog Search & Real-Time Availability:**
   - Multi-facet debounced search by title, author, ISBN, or subject.
   - Live physical copy inventory indicators (`Available on Shelf`, `Reserved`, `Checked Out`).
   - Shelf-level location breakdown (e.g., `Floor 2, Shelf CS-12`).
   - Earliest estimated availability calculation for checked-out books.

2. **Atomic Reservation Engine (Anti-Race Condition):**
   - Title-level reservation automatically secures the next available physical copy.
   - Guaranteed single-allocation via database row-locking (`FOR UPDATE SKIP LOCKED`), preventing double-booking even under peak registration surges.
   - Configurable 48-hour pickup window SLA with scannable Digital Pickup Pass.

3. **Automated FIFO Waitlist Queue:**
   - One-click waitlist joining when all physical copies of a title are checked out.
   - Automatic cascade: When a copy is checked in at the desk, Candidate #1 is automatically offered the book with a 24-hour claim window.
   - In-app alerts notify students the instant a returned copy is waiting for them.

4. **Circulation Desk (Staff Portal):**
   - Rapid barcode/pass lookup for physical desk handling.
   - One-click **"Issue to Student"** (marks copy `ISSUED` and creates loan record).
   - One-click **"Process Return"** (checks in copy and triggers automated waitlist promotion).
   - Live pickup shelf inventory view.

5. **Institutional Governance (Admin Console):**
   - Configurable pickup reservation duration (default 48h).
   - Configurable waitlist claim window (default 24h).
   - Maximum active reservation limit per student (default 3).
   - System health metrics and manual reservation-expiry sweeper trigger.

---

## 🏗️ Architecture & Technology Stack

- **Frontend:** React.js 18 (Vite + JavaScript / JSX + Tailwind CSS + Lucide Icons)
- **Backend API:** Node.js + Express (JavaScript ES Modules)
- **Database & Realtime:** Supabase (Free Tier PostgreSQL + Realtime CDC)
- **Concurrency & Locking:** PostgreSQL Atomic Stored Procedure (`place_reservation_atomic`)
- **Background Worker:** In-process `node-cron` running 5-minute sweeps for expired reservations and waitlist offers
- **Cost:** **$0 (100% Free Tier)**

---

## 🚀 Quick Start (Instant Zero-Setup Local Execution)

BookNest includes an integrated in-memory fallback store matching the Supabase schema, so you can test all features immediately without any configuration!

### 1. Start the Backend API Server
```bash
cd server
npm run dev
```
*Server boots on `http://localhost:5000` with background expiration scheduler active.*

### 2. Start the React Frontend
In a new terminal:
```bash
cd client
npm run dev
```
*Open `http://localhost:5173` in your browser.*

---

## ⚡ Connecting to Live Supabase (Free Tier)

When you are ready to connect to your live Supabase project:

1. Create a free project at [supabase.com](https://supabase.com).
2. Go to the **SQL Editor** in your Supabase dashboard and run the files in the `supabase/` directory in this order:
   - `supabase/schema.sql` (Creates tables, relations, and enables realtime replication)
   - `supabase/rpc_atomic_reservation.sql` (Creates stored procedures for atomic locking & queue cascades)
   - `supabase/seed.sql` (Populates demo books, physical copies, and profiles)
3. Copy your project URL and Anon/Service Key from **Project Settings > API**.
4. In `server/.env`:
   ```env
   PORT=5000
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_KEY=your-supabase-service-role-or-anon-key
   ```
5. In `client/.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
6. Restart both servers. BookNest will automatically switch to live Supabase!

---

## 👥 Demo Personas (Switchable in UI)

Use the top-right persona switcher to test different roles:
- **Alex Rivera (Student):** `student@booknest.edu` — Browse catalog, place reservations, view pickup passes.
- **Maria Chen (Student):** `maria@booknest.edu` — Test concurrent reservation and waitlist positions.
- **Dr. Eleanor Vance (Librarian):** `librarian@booknest.edu` — Access circulation desk, barcode scanner, issue/return books.
- **Chief Systems Admin (Admin):** `admin@booknest.edu` — Adjust policy limits, view system stats, trigger manual sweeps.
