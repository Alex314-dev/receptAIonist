/**
 * Seed sample calls + appointments so the dashboard and calendar look alive.
 *
 *   npm run seed
 *
 * Reads Supabase credentials from .env.local. Idempotent: clears previously
 * seeded rows (retell_call_id starting with "seed_") before inserting.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import {
  CALL_CATEGORIES,
  CATEGORY_META,
  type CallCategory,
} from "../lib/categories";
import type { Database, TranscriptTurn } from "../lib/db.types";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local",
  );
  process.exit(1);
}

const supabase = createClient<Database>(url, serviceKey, {
  auth: { persistSession: false },
});

// --- helpers ---------------------------------------------------------------

const rand = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T>(arr: readonly T[]): T => arr[rand(0, arr.length - 1)];

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// Weighted category distribution — store info & order status are most common.
const CATEGORY_WEIGHTS: Record<CallCategory, number> = {
  fitting_measurement: 3,
  alterations: 3,
  consultation: 2,
  store_information: 5,
  order_status: 5,
  other: 1,
};
const WEIGHTED_POOL: CallCategory[] = CALL_CATEGORIES.flatMap((c) =>
  Array<CallCategory>(CATEGORY_WEIGHTS[c]).fill(c),
);

function transcriptFor(category: CallCategory): TranscriptTurn[] {
  const greet: TranscriptTurn = {
    role: "agent",
    content:
      "Thank you for calling Bespoke & Co. Tailors, this is the front desk. How can I help you today?",
  };
  const turns: Record<CallCategory, TranscriptTurn[]> = {
    fitting_measurement: [
      { role: "user", content: "Hi, I'd like to come in to get measured for a new suit." },
      { role: "agent", content: "Wonderful. What day works best for you?" },
      { role: "user", content: "Could I do next Tuesday?" },
      { role: "agent", content: "Let me check… yes, that day is open. Can I get your name?" },
      { role: "user", content: "It's Daniel Reyes." },
      { role: "agent", content: "You're all set, Daniel. We'll see you then for your fitting." },
    ],
    alterations: [
      { role: "user", content: "I have a jacket that needs the sleeves taken in." },
      { role: "agent", content: "We can pin that for you. When would you like to bring it in?" },
      { role: "user", content: "Thursday afternoon if possible." },
      { role: "agent", content: "Thursday is available. May I have your name?" },
      { role: "user", content: "Maria Lindqvist." },
      { role: "agent", content: "Booked, Maria. Bring the jacket and we'll get it pinned." },
    ],
    consultation: [
      { role: "user", content: "I'm getting married and want advice on fabric and cut." },
      { role: "agent", content: "Congratulations! A consultation with a stylist is perfect for that." },
      { role: "user", content: "Can we set something up for Saturday?" },
      { role: "agent", content: "Saturday is open. Your name, please?" },
      { role: "user", content: "James Okafor." },
      { role: "agent", content: "All set, James. Our stylist will walk you through everything." },
    ],
    store_information: [
      { role: "user", content: "What are your hours and where are you located?" },
      { role: "agent", content: "We're at 42 Tailor's Row, open Mon–Sat 9am to 6pm. Street parking is available." },
      { role: "user", content: "Great, thank you." },
      { role: "agent", content: "My pleasure. Anything else I can help with?" },
    ],
    order_status: [
      { role: "user", content: "I'm calling to check if my suit is ready." },
      { role: "agent", content: "Let me check on that for you. It isn't quite ready yet — we'll call you as soon as it is." },
      { role: "user", content: "Okay, thanks for letting me know." },
      { role: "agent", content: "Of course. Thanks for your patience!" },
    ],
    other: [
      { role: "user", content: "Do you happen to sell gift cards?" },
      { role: "agent", content: "That's a great question — let me take your details and have a manager follow up with you on that." },
      { role: "user", content: "Sure, thanks." },
      { role: "agent", content: "Thank you for calling. We'll be in touch shortly." },
    ],
  };
  return [greet, ...turns[category]];
}

function summaryFor(category: CallCategory): string {
  const map: Record<CallCategory, string> = {
    fitting_measurement: "Customer booked a fitting & measurement appointment for a new suit.",
    alterations: "Customer scheduled an alterations appointment to adjust a jacket.",
    consultation: "Customer booked a styling consultation for an upcoming wedding.",
    store_information: "Customer asked about store hours, location, and parking.",
    order_status: "Customer asked about order status; informed it is not ready yet.",
    other: "Customer had a general inquiry that didn't fit other categories; manager to follow up.",
  };
  return map[category];
}

const NAMES = [
  "Daniel Reyes", "Maria Lindqvist", "James Okafor", "Sofia Bianchi",
  "Liam Murphy", "Aisha Khan", "Noah Schmidt", "Elena Petrova",
  "Marcus Cole", "Yuki Tanaka", "Omar Haddad", "Grace Bennett",
];

// --- seed ------------------------------------------------------------------

async function main() {
  console.log("Clearing previous seed data…");
  await supabase.from("appointments").delete().like("retell_call_id", "seed_%");
  await supabase.from("calls").delete().like("retell_call_id", "seed_%");

  const now = new Date();
  const months = [
    { year: now.getFullYear(), month: now.getMonth() }, // current
    {
      year: now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear(),
      month: now.getMonth() === 0 ? 11 : now.getMonth() - 1,
    }, // previous
  ];

  type CallInsert = Database["public"]["Tables"]["calls"]["Insert"];
  const calls: CallInsert[] = [];
  let n = 0;

  for (const { year, month } of months) {
    const total = rand(18, 24);
    const lastDay =
      year === now.getFullYear() && month === now.getMonth()
        ? now.getDate() // don't seed calls in the future
        : daysInMonth(year, month);

    for (let i = 0; i < total; i++) {
      const category = pick(WEIGHTED_POOL);
      const day = rand(1, lastDay);
      const hour = rand(9, 17);
      const minute = rand(0, 59);
      const start = new Date(year, month, day, hour, minute);
      const duration = rand(40, 280);
      const end = new Date(start.getTime() + duration * 1000);

      calls.push({
        retell_call_id: `seed_${++n}`,
        category,
        summary: summaryFor(category),
        transcript: transcriptFor(category),
        from_number: `+1555${String(rand(1000000, 9999999))}`,
        started_at: start.toISOString(),
        ended_at: end.toISOString(),
        duration_sec: duration,
      });
    }
  }

  console.log(`Inserting ${calls.length} calls…`);
  const { data: insertedCalls, error: callErr } = await supabase
    .from("calls")
    .insert(calls)
    .select("id, retell_call_id, category, started_at");
  if (callErr) throw callErr;

  // Build appointments from bookable calls, one per day (any category).
  const usedDates = new Set<string>();
  type ApptInsert = Database["public"]["Tables"]["appointments"]["Insert"];
  const appts: ApptInsert[] = [];

  for (const c of insertedCalls ?? []) {
    if (!c.category || !CATEGORY_META[c.category as CallCategory].bookable) {
      continue;
    }
    const date = ymd(new Date(c.started_at as string));
    if (usedDates.has(date)) continue;
    usedDates.add(date);
    appts.push({
      call_id: c.id,
      retell_call_id: c.retell_call_id,
      category: c.category as CallCategory,
      appt_date: date,
      customer_name: pick(NAMES),
      customer_phone: `+1555${String(rand(1000000, 9999999))}`,
      notes: summaryFor(c.category as CallCategory),
    });
  }

  // Add a few upcoming appointments this month so the calendar shows future slots.
  for (let i = 0; i < 4; i++) {
    const future = new Date(now);
    future.setDate(now.getDate() + rand(1, 20));
    const date = ymd(future);
    if (usedDates.has(date)) continue;
    usedDates.add(date);
    const category = pick(["fitting_measurement", "alterations", "consultation"] as const);
    appts.push({
      retell_call_id: null,
      category,
      appt_date: date,
      customer_name: pick(NAMES),
      customer_phone: `+1555${String(rand(1000000, 9999999))}`,
      notes: summaryFor(category),
    });
  }

  console.log(`Inserting ${appts.length} appointments…`);
  const { error: apptErr } = await supabase.from("appointments").insert(appts);
  if (apptErr) throw apptErr;

  console.log("✅ Seed complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
