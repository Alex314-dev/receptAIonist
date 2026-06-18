# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Mandatory Skills

These skills **must** be invoked before starting any work:

- **Before writing any implementation code** (features, bug fixes, refactors, behavior changes): invoke the `test-driven-development` skill.
- **Before writing or reviewing any Next.js code**: invoke the `next-best-practices` skill.

## Commands

```bash
npm run dev          # start dev server at http://localhost:3000
npm run build        # production build
npm run lint         # ESLint
npm run seed         # seed demo data into Supabase (requires .env.local)
npx tsx scripts/test-logic.ts   # run pure-logic tests (no framework, no DB)
```

There is no Jest/Vitest. The only automated tests are `scripts/test-logic.ts` — a plain TypeScript script that covers signature verification and Zod schemas. Run it with `npx tsx`.

## Architecture

### What this is

An AI voice receptionist for a tailor shop. A Retell agent handles incoming calls, books appointments, and answers questions. Staff use a Next.js dashboard to review call history, a calendar of appointments, and per-month stats.

### Data flow

```
Retell agent
  ├── custom functions (live during call)
  │     └── POST /api/retell/functions/{check-availability,book-appointment,find-next-available}
  │           └── writes to Supabase via createAdminClient()
  └── webhooks (call_started → call_ended → call_analyzed)
        └── POST /api/retell/webhook
              └── upserts/updates calls row; links appointment on call_analyzed

Supabase ──read──> Next.js Server Components (dashboard, calendar, conversations)
```

### Key structural rules

**Two Supabase clients with different access levels:**
- `lib/supabase/server.ts` — `createPublicClient()`: anon key, read-only, used by all Server Components via `lib/data.ts`. Safe to call in RSC; never use in API routes that write.
- `lib/supabase/admin.ts` — `createAdminClient()`: service-role key, bypasses RLS, used only in API route handlers and `scripts/seed.ts`. Never import into client components or RSC.

**`lib/categories.ts` is the single source of truth** for the call categories (`fitting_measurement`, `alterations`, `consultation`, `store_information`, `order_status`, and the catch-all `other`). The DB enum, Zod schemas, UI badges, chart colors, and calendar event colors all derive from it. If you add a category, start here and follow the references.

**All reads go through `lib/data.ts`.** Server Components call `getCalls()`, `getAppointments()`, or `getMonthStats(month)` — never query Supabase directly from a page or component.

**All writes go through API route handlers** under `app/api/retell/`. There are no Server Actions. Webhook writes use `createAdminClient()`; the webhook verifies the Retell HMAC signature before processing.

**`lib/db.types.ts` is hand-written** to mirror the SQL schema. If the schema changes, update both. (Could be replaced by `supabase gen types typescript` if the CLI is set up.)

### No authentication

This is a single-shop internal tool. RLS allows public reads; writes require the service-role key. There is no login flow.

### Tailwind v4 + react-big-calendar

Tailwind v4's CSS reset strips all default button styles. Any third-party component that relies on native button appearance (including `react-big-calendar`'s default toolbar) must be replaced with a custom component using explicit Tailwind classes.
