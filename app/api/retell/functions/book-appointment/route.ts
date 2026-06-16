import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { readVerifiedRetellBody } from "@/lib/retell/request";
import { bookAppointmentSchema } from "@/lib/validation/retell";
import type { CallCategory } from "@/lib/categories";

const UNIQUE_VIOLATION = "23505";

// Custom function the agent calls to confirm a booking.
// Inserts the appointment; the DB's one-per-day unique index is the source of
// truth, so a same-day collision returns date_taken even under a race.
export async function POST(request: Request) {
  const body = await readVerifiedRetellBody(request);
  if (!body.ok) return body.response;

  const parsed = bookAppointmentSchema.safeParse(body.json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { args, call } = parsed.data;
  const supabase = createAdminClient();

  const { error } = await supabase.from("appointments").insert({
    retell_call_id: call?.call_id ?? null,
    category: args.category as CallCategory,
    appt_date: args.date,
    customer_name: args.customer_name,
    customer_phone: args.customer_phone ?? null,
    notes: args.notes ?? null,
  });

  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      return NextResponse.json({
        success: false,
        reason: "date_taken",
        message: `Sorry, ${args.date} is already booked. Please offer another day.`,
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    date: args.date,
    message: `Booked ${args.customer_name} for ${args.date}.`,
  });
}
