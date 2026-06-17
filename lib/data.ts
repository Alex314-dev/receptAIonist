import { createPublicClient } from "@/lib/supabase/server";
import { CALL_CATEGORIES, type CallCategory } from "@/lib/categories";
import {
  APPOINTMENTS_PAGE_SIZE,
  type AppointmentFilters,
} from "@/lib/appointments";
import { monthRange } from "@/lib/format";
import { paginate, type PageInfo } from "@/lib/pagination";
import type { Appointment, Call } from "@/lib/db.types";

// Server-side reads used by the dashboard, conversations, and calendar pages.

export const CALLS_PAGE_SIZE = 10;

export type CallsPage = PageInfo & { calls: Call[] };

/**
 * Returns one page of calls (newest first) plus the pagination metadata needed
 * to render page controls. `requestedPage` is clamped to the valid range.
 */
export async function getCalls(requestedPage = 1): Promise<CallsPage> {
  const supabase = createPublicClient();

  const { count, error: countError } = await supabase
    .from("calls")
    .select("*", { count: "exact", head: true });
  if (countError) throw countError;

  const info = paginate(count ?? 0, requestedPage, CALLS_PAGE_SIZE);

  const { data, error } = await supabase
    .from("calls")
    .select("*")
    .order("started_at", { ascending: false, nullsFirst: false })
    .range(info.from, info.to);
  if (error) throw error;

  return { ...info, calls: data ?? [] };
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

export type AppointmentsPage = PageInfo & { appointments: Appointment[] };

// Narrows a Supabase appointments query by the active filters. Applied to both
// the count and the data query so they stay in agreement (same as getCalls).
function applyAppointmentFilters<
  T extends {
    eq(column: string, value: string): T;
    ilike(column: string, pattern: string): T;
  },
>(query: T, filters: AppointmentFilters): T {
  let q = query;
  if (filters.category) q = q.eq("category", filters.category);
  if (filters.customer) q = q.eq("customer_name", filters.customer);
  if (filters.phone) q = q.ilike("customer_phone", `%${filters.phone}%`);
  if (filters.notes) q = q.ilike("notes", `%${filters.notes}%`);
  return q;
}

/**
 * Returns one filtered page of appointments plus pagination metadata.
 * `requestedPage` is clamped to the valid range.
 */
export async function getAppointmentsPage(
  requestedPage: number,
  filters: AppointmentFilters,
): Promise<AppointmentsPage> {
  const supabase = createPublicClient();

  const { count, error: countError } = await applyAppointmentFilters(
    supabase.from("appointments").select("*", { count: "exact", head: true }),
    filters,
  );
  if (countError) throw countError;

  const info = paginate(count ?? 0, requestedPage, APPOINTMENTS_PAGE_SIZE);

  const { data, error } = await applyAppointmentFilters(
    supabase.from("appointments").select("*"),
    filters,
  )
    .order("appt_date", { ascending: filters.sort !== "desc" })
    .range(info.from, info.to);
  if (error) throw error;

  return { ...info, appointments: data ?? [] };
}

/** Distinct, sorted customer names for the searchable filter list. */
export async function getAppointmentCustomers(): Promise<string[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("customer_name")
    .not("customer_name", "is", null);
  if (error) throw error;

  const names = new Set(
    (data ?? [])
      .map((row) => row.customer_name)
      .filter((name): name is string => Boolean(name)),
  );
  return [...names].sort((a, b) => a.localeCompare(b));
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
