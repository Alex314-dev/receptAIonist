import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { readVerifiedRetellBody } from "@/lib/retell/request";
import { checkAvailabilitySchema } from "@/lib/validation/retell";

// Custom function the agent calls before offering a slot.
// Returns whether the requested day is free (one appointment per day total).
export async function POST(request: Request) {
  const body = await readVerifiedRetellBody(request);
  if (!body.ok) return body.response;

  const parsed = checkAvailabilitySchema.safeParse(body.json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { date } = parsed.data.args;
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("appointments")
    .select("id")
    .eq("appt_date", date)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const available = !data;
  return NextResponse.json({
    available,
    date,
    message: available
      ? `${date} is available.`
      : `${date} is already booked. Please offer the customer a different day.`,
  });
}
