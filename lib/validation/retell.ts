import { z } from "zod";
import { BOOKABLE_CATEGORIES, CALL_CATEGORIES } from "@/lib/categories";

// ---------------------------------------------------------------------------
// Webhook payloads (call_started / call_ended / call_analyzed)
// Fields are kept permissive because Retell includes many we don't use and the
// exact set varies by event. We only require what each handler needs.
// ---------------------------------------------------------------------------

const transcriptTurnSchema = z.object({
  role: z.enum(["agent", "user"]).catch("agent"),
  content: z.string().default(""),
});

const callAnalysisSchema = z.object({
  call_summary: z.string().nullish(),
  custom_analysis_data: z
    .object({
      // Retell post-call analysis writes the chosen category here.
      call_category: z.enum(CALL_CATEGORIES).nullish(),
      // Short post-call summary; preferred over the generic call_summary.
      call_brief: z.string().nullish(),
    })
    .nullish(),
});

const callObjectSchema = z.object({
  call_id: z.string().min(1),
  from_number: z.string().nullish(),
  start_timestamp: z.number().nullish(), // epoch ms
  end_timestamp: z.number().nullish(),
  transcript_object: z.array(transcriptTurnSchema).nullish(),
  call_analysis: callAnalysisSchema.nullish(),
});

export const retellWebhookSchema = z.object({
  event: z.enum(["call_started", "call_ended", "call_analyzed"]),
  call: callObjectSchema,
});

export type RetellWebhook = z.infer<typeof retellWebhookSchema>;

// ---------------------------------------------------------------------------
// Custom function payloads (invoked live during a call)
// ---------------------------------------------------------------------------

// Retell sends the call context plus the function args under `args`.
const functionCallContext = z.object({
  call: z.object({ call_id: z.string().min(1) }).nullish(),
});

export const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected date in YYYY-MM-DD format");

export const checkAvailabilitySchema = functionCallContext.extend({
  args: z.object({ date: dateString }),
});

export type CheckAvailabilityArgs = z.infer<typeof checkAvailabilitySchema>;

export const findNextAvailableSchema = functionCallContext.extend({
  args: z.object({ from_date: dateString }),
});

export type FindNextAvailableArgs = z.infer<typeof findNextAvailableSchema>;

export const bookAppointmentSchema = functionCallContext.extend({
  args: z.object({
    date: dateString,
    category: z.enum(BOOKABLE_CATEGORIES as [string, ...string[]]),
    customer_name: z.string().min(1),
    customer_phone: z.string().nullish(),
    notes: z.string().nullish(),
  }),
});

export type BookAppointmentArgs = z.infer<typeof bookAppointmentSchema>;
