import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateAppointmentSchema } from "@/lib/validation/appointments";
import { formatDate } from "@/lib/format";
import type { CallCategory } from "@/lib/categories";

const UNIQUE_VIOLATION = "23505";

// Dashboard-facing edit. The DB's one-per-day unique index is the source of
// truth, so a collision returns date_taken even if the live check passed.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { date, category, customer_name, customer_phone, notes } = parsed.data;
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("appointments")
    .update({
      category: category as CallCategory,
      appt_date: date,
      customer_name,
      customer_phone: customer_phone ?? null,
      notes: notes ?? null,
    })
    .eq("id", id)
    .select("id");

  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      return NextResponse.json(
        {
          ok: false,
          reason: "date_taken",
          message: `${formatDate(date)} is already booked.`,
        },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data || data.length === 0) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = createAdminClient();

  const { error } = await supabase.from("appointments").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
