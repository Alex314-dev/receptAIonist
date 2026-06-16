import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { readVerifiedRetellBody } from "@/lib/retell/request";
import { findNextAvailableSchema } from "@/lib/validation/retell";

const SEARCH_WINDOW_DAYS = 30;

// Scans forward from from_date (inclusive) and returns the first date with no
// appointment. Checks up to SEARCH_WINDOW_DAYS ahead.
export async function POST(request: Request) {
  const body = await readVerifiedRetellBody(request);
  if (!body.ok) return body.response;

  const parsed = findNextAvailableSchema.safeParse(body.json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { from_date } = parsed.data.args;
  const supabase = createAdminClient();

  // Build the full candidate range first, then subtract taken dates.
  const start = new Date(from_date);
  const end = new Date(start);
  end.setDate(end.getDate() + SEARCH_WINDOW_DAYS - 1);

  const endStr = end.toISOString().slice(0, 10);

  const { data: takenRows, error } = await supabase
    .from("appointments")
    .select("appt_date")
    .gte("appt_date", from_date)
    .lte("appt_date", endStr);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const takenDates = new Set((takenRows ?? []).map((r) => r.appt_date));

  for (let i = 0; i < SEARCH_WINDOW_DAYS; i++) {
    const candidate = new Date(start);
    candidate.setDate(start.getDate() + i);
    const candidateStr = candidate.toISOString().slice(0, 10);
    if (!takenDates.has(candidateStr)) {
      return NextResponse.json({
        available: true,
        date: candidateStr,
        message: `The next available date is ${candidateStr}.`,
      });
    }
  }

  return NextResponse.json({
    available: false,
    date: null,
    message: `No available dates found in the next ${SEARCH_WINDOW_DAYS} days.`,
  });
}
