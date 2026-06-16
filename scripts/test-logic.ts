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

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
