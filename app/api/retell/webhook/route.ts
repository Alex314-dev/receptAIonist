import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { retellWebhookSchema } from "@/lib/validation/retell";
import { signatureRequired, verifyRetellSignature } from "@/lib/retell/verify";
import type { TranscriptTurn } from "@/lib/db.types";

// Single endpoint for all Retell call-lifecycle events.
//   call_started  -> create/upsert the call row
//   call_ended    -> persist transcript, timestamps, duration
//   call_analyzed -> persist category + summary, link any appointment
export async function POST(request: Request) {
  const rawBody = await request.text();

  const signature = request.headers.get("x-retell-signature");
  if (signatureRequired() && !verifyRetellSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = retellWebhookSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { event, call } = parsed.data;
  const supabase = createAdminClient();

  if (event === "call_started") {
    const { error } = await supabase.from("calls").upsert(
      {
        retell_call_id: call.call_id,
        from_number: call.from_number ?? null,
        started_at: toIso(call.start_timestamp),
      },
      { onConflict: "retell_call_id" },
    );
    if (error) return dbError(error.message);
  }

  if (event === "call_ended") {
    const transcript: TranscriptTurn[] | null =
      call.transcript_object?.map((t) => ({
        role: t.role,
        content: t.content,
      })) ?? null;

    const { error } = await supabase
      .from("calls")
      .update({
        transcript,
        started_at: toIso(call.start_timestamp),
        ended_at: toIso(call.end_timestamp),
        duration_sec: durationSec(call.start_timestamp, call.end_timestamp),
      })
      .eq("retell_call_id", call.call_id);
    if (error) return dbError(error.message);
  }

  if (event === "call_analyzed") {
    const analysis = call.call_analysis;
    const { error } = await supabase
      .from("calls")
      .update({
        category: analysis?.custom_analysis_data?.call_category ?? null,
        summary:
          analysis?.custom_analysis_data?.call_brief ??
          analysis?.call_summary ??
          null,
      })
      .eq("retell_call_id", call.call_id);
    if (error) return dbError(error.message);

    // Link any appointment booked during this call to the now-existing row.
    await linkAppointment(supabase, call.call_id);
  }

  return NextResponse.json({ received: true });
}

async function linkAppointment(
  supabase: ReturnType<typeof createAdminClient>,
  retellCallId: string,
) {
  const { data: callRow } = await supabase
    .from("calls")
    .select("id")
    .eq("retell_call_id", retellCallId)
    .maybeSingle();

  if (callRow) {
    await supabase
      .from("appointments")
      .update({ call_id: callRow.id })
      .eq("retell_call_id", retellCallId)
      .is("call_id", null);
  }
}

function toIso(epochMs: number | null | undefined): string | null {
  return epochMs ? new Date(epochMs).toISOString() : null;
}

function durationSec(
  start: number | null | undefined,
  end: number | null | undefined,
): number | null {
  if (!start || !end) return null;
  return Math.max(0, Math.round((end - start) / 1000));
}

function dbError(message: string) {
  return NextResponse.json({ error: message }, { status: 500 });
}
