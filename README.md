# receptAIonist 🪡

An AI voice receptionist for a suit tailor shop, paired with a lightweight web app. A
[Retell](https://retellai.com) agent answers incoming calls, books appointments, and answers
store/order questions; staff review everything in a Next.js dashboard.

## Features

- **AI receptionist** (Retell hosted LLM + custom functions) that categorizes every call into one of
  five categories and books appointments live during the call.
- **Conversations** — list of answered calls with intent, time, and duration; expand any row for the
  full transcript.
- **Calendar** — `react-big-calendar` month view of appointments (one per day); click an event for a
  read-only details card.
- **Dashboard** — per-month pie chart of calls by category and a bar chart of calls per day.

| Category | Calendar? | Behavior |
|---|---|---|
| Fitting & measurement | ✅ | Books a slot |
| Alterations | ✅ | Books a slot |
| Consultation | ✅ | Books a slot |
| Store information | ❌ | Agent answers from shop info |
| Order status | ❌ | Agent replies "not ready yet" |

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind v4 · Supabase · Zod · react-big-calendar · recharts · Retell.

## Setup

1. **Install**

   ```bash
   npm install
   ```

2. **Supabase** — create a project, then run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
   in the SQL editor.

3. **Environment** — copy `.env.example` to `.env.local` and fill in:

   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   RETELL_API_KEY=
   RETELL_AGENT_ID=
   ```

4. **Seed demo data** (optional, recommended for a populated dashboard/calendar)

   ```bash
   npm run seed
   ```

5. **Run**

   ```bash
   npm run dev      # http://localhost:3000
   ```

6. **Connect Retell** — follow [`docs/retell-setup.md`](docs/retell-setup.md) to configure the agent,
   custom functions, post-call analysis, and webhook (use a cloudflared tunnel for local development).

## How call data flows

```
Retell agent ── custom functions ──> /api/retell/functions/{check-availability,book-appointment} ──> Supabase
             ── webhooks          ──> /api/retell/webhook (call_started | call_ended | call_analyzed) ──> Supabase
Web app (Server Components) <── reads ── Supabase
```

## Notes / scope

- No authentication (single-shop internal tool).
- No real order/inventory system — order status is a canned reply.
- One appointment per day total, enforced by a unique index on `appointments.appt_date`.
