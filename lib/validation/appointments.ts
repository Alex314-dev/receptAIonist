import { z } from "zod";
import { BOOKABLE_CATEGORIES } from "@/lib/categories";
import { dateString } from "@/lib/validation/retell";

// Dashboard-facing payload for editing an existing appointment. Unlike the
// Retell function schemas there is no call context — staff submit this directly
// from the Appointments page. Mirrors the bookable fields of an appointment.
export const updateAppointmentSchema = z.object({
  date: dateString,
  category: z.enum(BOOKABLE_CATEGORIES as [string, ...string[]]),
  customer_name: z.string().min(1),
  customer_phone: z.string().nullish(),
  notes: z.string().nullish(),
});

export type UpdateAppointmentArgs = z.infer<typeof updateAppointmentSchema>;
