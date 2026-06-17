// Pure helpers for the Appointments page filter bar. No DB/Supabase imports so
// this stays unit-testable from scripts/test-logic.ts (like lib/pagination.ts).
import { CALL_CATEGORIES, type CallCategory } from "@/lib/categories";

export const APPOINTMENTS_PAGE_SIZE = 10;

export type AppointmentSort = "asc" | "desc";

export type AppointmentFilters = {
  /** appt_date ordering; defaults to "asc". */
  sort: AppointmentSort;
  /** Exact category match. */
  category?: CallCategory;
  /** Exact customer-name match (chosen from the searchable list). */
  customer?: string;
  /** Case-insensitive substring match on the phone. */
  phone?: string;
  /** Case-insensitive substring match on the notes. */
  notes?: string;
};

function cleanText(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function isCategory(value: string | undefined): value is CallCategory {
  return (CALL_CATEGORIES as readonly string[]).includes(value ?? "");
}

/**
 * Normalizes raw URL search params into a typed filter set: sort defaults to
 * ascending (any unknown value falls back), category is validated against the
 * enum, and blank/whitespace text filters are dropped.
 */
export function parseAppointmentFilters(
  params: Record<string, string | undefined>,
): AppointmentFilters {
  return {
    sort: params.sort === "desc" ? "desc" : "asc",
    category: isCategory(params.category) ? params.category : undefined,
    customer: cleanText(params.customer),
    phone: cleanText(params.phone),
    notes: cleanText(params.notes),
  };
}

/**
 * The active (non-default) filters as a flat string map, for building hrefs
 * (e.g. pagination links) that preserve the current filter state.
 */
export function appointmentFilterParams(
  filters: AppointmentFilters,
): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.sort === "desc") params.sort = "desc";
  if (filters.category) params.category = filters.category;
  if (filters.customer) params.customer = filters.customer;
  if (filters.phone) params.phone = filters.phone;
  if (filters.notes) params.notes = filters.notes;
  return params;
}
