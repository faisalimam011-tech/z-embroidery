# Z. Embroidery

**Z. Embroidery — Pro Management System**

A mobile-first PWA for managing embroidery work orders, labour tracking, expense records, client profiles, and shift-change push notifications. Built for day-to-day use on iPhone.

---

## Features

- Work order management (create, edit, settle, photo upload)
- Labour tracking with stitch counts and settlement history
- Expense recording and reporting
- Client directory with photos and contact info
- Live order banner with in-app jump navigation
- Shift change push notifications (Web Push, works when app is closed)
- Multi-theme support (Professional Blue, Dark, Amber, and more)
- Biometric authentication (Face ID / Touch ID via WebAuthn)
- Vercel Cron jobs for scheduled push notifications at 9am/9pm IST
- Supabase as cloud database with real-time sync

---

## Local Installation

```bash
git clone git@github.com-personal:faisalimam011-tech/z-embroidery.git
cd z-embroidery
npm install
```

---

## Required Environment Variables

Copy `.env.example` to `.env.local` and fill in values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Optional | Override Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Optional | Override Supabase anon/publishable key |
| `VAPID_PUBLIC_KEY` | For push notifications | Generate with `npx web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | Server-side only | Set in Vercel env vars, never in frontend |
| `APP_ORIGIN` | Server-side | e.g. `https://z-embroidery.vercel.app` |

> **Note:** The app ships with built-in Supabase defaults for personal use. The `VAPID_PRIVATE_KEY` must **never** appear in frontend code or be committed to Git.

---

## Development

```bash
npm run dev
```

App runs at `http://localhost:5173`

---

## Build

```bash
npm run build
```

Output goes to `dist/`. The `public/sw.js` service worker is copied as-is (not bundled by Vite).

---

## Deployment

Deployed on **Vercel** with serverless API routes in `api/push/`.

```bash
npx vercel --prod
```

### Required Vercel Environment Variables (set in Vercel Dashboard)

- `VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `APP_ORIGIN`

### Vercel Cron (configured in `vercel.json`)

| Schedule | UTC | IST | Action |
|---|---|---|---|
| `30 3 * * *` | 03:30 | 09:00 | Morning shift notification |
| `30 15 * * *` | 15:30 | 21:00 | Evening shift notification |

### Supabase Tables Required

Run this SQL in your Supabase Dashboard → SQL Editor:

```sql
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all" ON push_subscriptions FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS shift_config (
  id integer DEFAULT 1 PRIMARY KEY CHECK (id = 1),
  day_worker_name text NOT NULL DEFAULT 'Sahil',
  night_worker_name text NOT NULL DEFAULT 'Dilshad',
  updated_at timestamptz DEFAULT now()
);
INSERT INTO shift_config (id, day_worker_name, night_worker_name)
VALUES (1, 'Sahil', 'Dilshad') ON CONFLICT (id) DO NOTHING;
ALTER TABLE shift_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all" ON shift_config FOR ALL TO anon USING (true) WITH CHECK (true);
```

---

## Stack

- **React 18** + **Vite** + **Tailwind CSS 3**
- **Supabase** (PostgreSQL, Row Level Security)
- **Vercel** (hosting, serverless functions, cron)
- **Web Push API** + **Service Worker** (push notifications)
- **lucide-react** (icons)
