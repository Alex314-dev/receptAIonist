import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dateString } from "@/lib/validation/retell";

// Dashboard-facing availability check used by the edit form to warn the user
// live, before saving, when a day is already booked. `exclude` is the id of the
// appointment being edited so keeping its own date reads as available.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const parsed = dateString.safeParse(searchParams.get("date"));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Expected date in YYYY-MM-DD format" },
      { status: 400 },
    );
  }
  const date = parsed.data;
  const exclude = searchParams.get("exclude");

  const supabase = createAdminClient();
  let query = supabase
    .from("appointments")
    .select("id")
    .eq("appt_date", date)
    .limit(1);
  if (exclude) query = query.neq("id", exclude);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ available: (data ?? []).length === 0 });
}
