/**
 * Pure-logic checks for the Retell signature verifier and Zod schemas.
 * No network/database required.
 *
 *   npx tsx scripts/test-logic.ts
 */
import crypto from "node:crypto";
import { verifyRetellSignature } from "../lib/retell/verify";
import {
  retellWebhookSchema,
  checkAvailabilitySchema,
  bookAppointmentSchema,
} from "../lib/validation/retell";
import { updateAppointmentSchema } from "../lib/validation/appointments";
import { parseAppointmentFilters } from "../lib/appointments";
import { paginate } from "../lib/pagination";
import { shopSettingsSchema } from "../lib/validation/settings";
import { centsToInput, inputToCents, DEFAULT_SETTINGS } from "../lib/settings";
import {
  CALL_CATEGORIES,
  BOOKABLE_CATEGORIES,
  categoryLabel,
  isBookable,
} from "../lib/categories";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.error(`  ✗ ${name}`);
  }
}

function sign(rawBody: string, apiKey: string, ts = Date.now()): string {
  const digest = crypto
    .createHmac("sha256", apiKey)
    .update(rawBody + ts)
    .digest("hex");
  return `v=${ts},d=${digest}`;
}

console.log("Signature verification:");
{
  const key = "test_api_key";
  const body = JSON.stringify({ event: "call_started" });
  check("valid signature passes", verifyRetellSignature(body, sign(body, key), key));
  check(
    "tampered body fails",
    !verifyRetellSignature(body + "x", sign(body, key), key),
  );
  check(
    "stale timestamp fails",
    !verifyRetellSignature(body, sign(body, key, Date.now() - 10 * 60 * 1000), key),
  );
  check("missing signature fails", !verifyRetellSignature(body, null, key));
  check("malformed header fails", !verifyRetellSignature(body, "garbage", key));
}

console.log("Call categories:");
{
  check(
    "'other' is a known category",
    (CALL_CATEGORIES as readonly string[]).includes("other"),
  );
  check("'other' label is 'Other'", categoryLabel("other") === "Other");
  check("'other' is not bookable", isBookable("other") === false);
  check(
    "'other' excluded from bookable categories",
    !(BOOKABLE_CATEGORIES as readonly string[]).includes("other"),
  );
  check(
    "call_analyzed with 'other' category valid",
    retellWebhookSchema.safeParse({
      event: "call_analyzed",
      call: {
        call_id: "abc",
        call_analysis: {
          custom_analysis_data: { call_category: "other" },
        },
      },
    }).success,
  );
  check(
    "book 'other' category rejected (non-bookable)",
    !bookAppointmentSchema.safeParse({
      args: { date: "2026-06-20", category: "other", customer_name: "Jo" },
    }).success,
  );
}

console.log("Webhook schema:");
{
  check(
    "call_started valid",
    retellWebhookSchema.safeParse({
      event: "call_started",
      call: { call_id: "abc", from_number: "+15551234567", start_timestamp: 1 },
    }).success,
  );
  check(
    "call_analyzed with category valid",
    retellWebhookSchema.safeParse({
      event: "call_analyzed",
      call: {
        call_id: "abc",
        call_analysis: {
          call_summary: "x",
          custom_analysis_data: { call_category: "alterations" },
        },
      },
    }).success,
  );
  check(
    "unknown event rejected",
    !retellWebhookSchema.safeParse({ event: "nope", call: { call_id: "a" } })
      .success,
  );
  check(
    "missing call_id rejected",
    !retellWebhookSchema.safeParse({ event: "call_started", call: {} }).success,
  );
}

console.log("Custom-function schemas:");
{
  check(
    "check_availability valid",
    checkAvailabilitySchema.safeParse({ args: { date: "2026-06-20" } }).success,
  );
  check(
    "bad date format rejected",
    !checkAvailabilitySchema.safeParse({ args: { date: "June 20" } }).success,
  );
  check(
    "book bookable category valid",
    bookAppointmentSchema.safeParse({
      call: { call_id: "abc" },
      args: { date: "2026-06-20", category: "fitting_measurement", customer_name: "Jo" },
    }).success,
  );
  check(
    "book non-bookable category rejected",
    !bookAppointmentSchema.safeParse({
      args: { date: "2026-06-20", category: "order_status", customer_name: "Jo" },
    }).success,
  );
  check(
    "book missing name rejected",
    !bookAppointmentSchema.safeParse({
      args: { date: "2026-06-20", category: "alterations" },
    }).success,
  );
}

console.log("Update-appointment schema (dashboard edit):");
{
  check(
    "valid update payload passes",
    updateAppointmentSchema.safeParse({
      date: "2026-06-20",
      category: "consultation",
      customer_name: "Jo",
      customer_phone: "+15551234567",
      notes: "hem trousers",
    }).success,
  );
  check(
    "optional phone and notes may be omitted",
    updateAppointmentSchema.safeParse({
      date: "2026-06-20",
      category: "alterations",
      customer_name: "Jo",
    }).success,
  );
  check(
    "non-bookable category rejected",
    !updateAppointmentSchema.safeParse({
      date: "2026-06-20",
      category: "order_status",
      customer_name: "Jo",
    }).success,
  );
  check(
    "missing customer name rejected",
    !updateAppointmentSchema.safeParse({
      date: "2026-06-20",
      category: "alterations",
      customer_name: "",
    }).success,
  );
  check(
    "bad date format rejected",
    !updateAppointmentSchema.safeParse({
      date: "June 20",
      category: "alterations",
      customer_name: "Jo",
    }).success,
  );
}

console.log("Shop settings schema:");
{
  const valid = DEFAULT_SETTINGS;
  check("default settings pass", shopSettingsSchema.safeParse(valid).success);
  check(
    "empty shop_name rejected",
    !shopSettingsSchema.safeParse({ ...valid, shop_name: "  " }).success,
  );
  check(
    "bad time format rejected",
    !shopSettingsSchema.safeParse({
      ...valid,
      hours: { ...valid.hours, mon: { open: "9am", close: "18:00" } },
    }).success,
  );
  check(
    "open >= close rejected",
    !shopSettingsSchema.safeParse({
      ...valid,
      hours: { ...valid.hours, mon: { open: "18:00", close: "09:00" } },
    }).success,
  );
  check(
    "closed day (null) allowed",
    shopSettingsSchema.safeParse({
      ...valid,
      hours: { ...valid.hours, sun: null },
    }).success,
  );
  check(
    "negative price rejected",
    !shopSettingsSchema.safeParse({ ...valid, price_fitting_cents: -1 }).success,
  );
  check(
    "unknown currency rejected",
    !shopSettingsSchema.safeParse({ ...valid, currency: "XYZ" }).success,
  );
}

console.log("Price helpers:");
{
  check("centsToInput(90000) -> '900.00'", centsToInput(90000) === "900.00");
  check("centsToInput(2500) -> '25.00'", centsToInput(2500) === "25.00");
  check("centsToInput(0) -> '0.00'", centsToInput(0) === "0.00");
  check("inputToCents('900.00') -> 90000", inputToCents("900.00") === 90000);
  check("inputToCents('25.5') -> 2550", inputToCents("25.5") === 2550);
  check(
    "round-trips through cents",
    inputToCents(centsToInput(90000)) === 90000,
  );
}

console.log("Appointment filter parsing:");
{
  check(
    "defaults to ascending sort with no filters",
    (() => {
      const f = parseAppointmentFilters({});
      return (
        f.sort === "asc" &&
        f.category === undefined &&
        f.customer === undefined &&
        f.phone === undefined &&
        f.notes === undefined
      );
    })(),
  );
  check(
    "honors descending sort",
    parseAppointmentFilters({ sort: "desc" }).sort === "desc",
  );
  check(
    "junk sort falls back to ascending",
    parseAppointmentFilters({ sort: "sideways" }).sort === "asc",
  );
  check(
    "valid category kept",
    parseAppointmentFilters({ category: "alterations" }).category ===
      "alterations",
  );
  check(
    "invalid category dropped",
    parseAppointmentFilters({ category: "nope" }).category === undefined,
  );
  check(
    "blank/whitespace text filters dropped",
    (() => {
      const f = parseAppointmentFilters({
        customer: "  ",
        phone: "",
        notes: "   ",
      });
      return (
        f.customer === undefined &&
        f.phone === undefined &&
        f.notes === undefined
      );
    })(),
  );
  check(
    "text filters trimmed and kept",
    (() => {
      const f = parseAppointmentFilters({
        customer: " Grace Bennett ",
        phone: " 555 ",
        notes: " jacket ",
      });
      return (
        f.customer === "Grace Bennett" &&
        f.phone === "555" &&
        f.notes === "jacket"
      );
    })(),
  );
  check(
    "missing (undefined) params are ignored",
    parseAppointmentFilters({ customer: undefined }).customer === undefined,
  );
}

console.log("Pagination:");
{
  check(
    "25 items, page 1 -> rows 0..9",
    (() => {
      const p = paginate(25, 1, 10);
      return p.page === 1 && p.from === 0 && p.to === 9 && p.totalPages === 3;
    })(),
  );
  check(
    "25 items, last page is partial",
    (() => {
      const p = paginate(25, 3, 10);
      return p.page === 3 && p.from === 20 && p.to === 29;
    })(),
  );
  check(
    "page above range clamps to last page",
    paginate(25, 99, 10).page === 3,
  );
  check("page below 1 clamps to 1", paginate(25, 0, 10).page === 1);
  check(
    "empty list still reports one page",
    (() => {
      const p = paginate(0, 1, 10);
      return p.totalPages === 1 && p.page === 1 && p.from === 0;
    })(),
  );
  check("exact multiple has no extra page", paginate(20, 1, 10).totalPages === 2);
  check("NaN page falls back to 1", paginate(25, Number.NaN, 10).page === 1);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
