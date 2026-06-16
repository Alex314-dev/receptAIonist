import { createPublicClient } from "@/lib/supabase/server";
import { CALL_CATEGORIES, type CallCategory } from "@/lib/categories";
import { monthRange } from "@/lib/format";
import type { Appointment, Call } from "@/lib/db.types";

// Server-side reads used by the dashboard, conversations, and calendar pages.

export async function getCalls(): Promise<Call[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("calls")
    .select("*")
    .order("started_at", { ascending: false, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

export async function getAppointments(): Promise<Appointment[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .order("appt_date", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export type MonthStats = {
  total: number;
  byCategory: { category: CallCategory; count: number }[];
  byDay: { day: number; count: number }[];
};

/** Aggregates calls within a "YYYY-MM" month for the dashboard charts. */
export async function getMonthStats(month: string): Promise<MonthStats> {
  const supabase = createPublicClient();
  const { start, end } = monthRange(month);

  const { data, error } = await supabase
    .from("calls")
    .select("category, started_at")
    .gte("started_at", start)
    .lt("started_at", end);
  if (error) throw error;

  const rows = data ?? [];

  const categoryCounts = new Map<CallCategory, number>();
  const dayCounts = new Map<number, number>();

  for (const row of rows) {
    if (row.category) {
      categoryCounts.set(
        row.category,
        (categoryCounts.get(row.category) ?? 0) + 1,
      );
    }
    if (row.started_at) {
      const day = new Date(row.started_at).getDate();
      dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
    }
  }

  // Stable category order; include zero-count categories for a complete legend.
  const byCategory = CALL_CATEGORIES.map((category) => ({
    category,
    count: categoryCounts.get(category) ?? 0,
  })).filter((c) => c.count > 0);

  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const byDay = Array.from({ length: daysInMonth }, (_, i) => ({
    day: i + 1,
    count: dayCounts.get(i + 1) ?? 0,
  }));

  return { total: rows.length, byCategory, byDay };
}
