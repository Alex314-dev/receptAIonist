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
import { paginate } from "../lib/pagination";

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
