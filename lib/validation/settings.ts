import { z } from "zod";
import { CURRENCY_CODES } from "@/lib/settings";

// Validates the shop-settings payload POSTed by the dashboard form and the
// shape persisted to data/shop-settings.json. Kept strict: this is the source
// the Retell agent reads back to callers.

const timeString = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "Expected time in HH:MM format");

const dayHoursSchema = z
  .object({ open: timeString, close: timeString })
  .refine((h) => h.open < h.close, {
    message: "Opening time must be before closing time",
  })
  .nullable(); // null = closed that day

const weekHoursSchema = z.object({
  mon: dayHoursSchema,
  tue: dayHoursSchema,
  wed: dayHoursSchema,
  thu: dayHoursSchema,
  fri: dayHoursSchema,
  sat: dayHoursSchema,
  sun: dayHoursSchema,
});

const priceCents = z.number().int().min(0);

export const shopSettingsSchema = z.object({
  shop_name: z.string().trim().min(1, "Shop name is required"),
  address: z.string().trim(),
  currency: z.enum(CURRENCY_CODES),
  hours: weekHoursSchema,
  price_fitting_cents: priceCents,
  price_alterations_cents: priceCents,
  price_consultation_cents: priceCents,
});

export type ShopSettingsInput = z.infer<typeof shopSettingsSchema>;
