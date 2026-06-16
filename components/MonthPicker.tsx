"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { currentMonth, formatMonthLabel } from "@/lib/format";

/** Adds `delta` months to a "YYYY-MM" string, returning "YYYY-MM". */
function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const MONTHS_BACK = 12;
const MONTHS_AHEAD = 6;

/**
 * A window around the current month — `MONTHS_BACK` past and `MONTHS_AHEAD`
 * future months (appointments are booked ahead), newest first. The currently
 * selected month is always included even if it falls outside that window.
 */
function monthOptions(selected: string): string[] {
  const now = currentMonth();
  const months = Array.from(
    { length: MONTHS_BACK + MONTHS_AHEAD + 1 },
    (_, i) => shiftMonth(now, MONTHS_AHEAD - i),
  );
  if (!months.includes(selected)) {
    months.push(selected);
  }
  return months.sort().reverse();
}

export function MonthPicker({ month }: { month: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function onChange(next: string) {
    if (!next) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("month", next);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <label className="flex items-center gap-2 text-sm text-gray-600">
      <span className="font-medium">Month</span>
      <select
        value={month}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      >
        {monthOptions(month).map((m) => (
          <option key={m} value={m}>
            {formatMonthLabel(m)}
          </option>
        ))}
      </select>
    </label>
  );
}
