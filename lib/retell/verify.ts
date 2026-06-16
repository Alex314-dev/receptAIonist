import crypto from "node:crypto";

// Retell webhook signature verification (no SDK helper in retell-sdk v5).
// Header format:  X-Retell-Signature: v={timestampMs},d={hexHmac}
// Digest:         HMAC-SHA256(rawBody + timestamp, apiKey) as hex
// See https://docs.retellai.com/features/secure-webhook
//
// IMPORTANT: pass the *raw* request body string, never a re-serialized JSON.

const FIVE_MINUTES_MS = 5 * 60 * 1000;

export function verifyRetellSignature(
  rawBody: string,
  signatureHeader: string | null,
  apiKey = process.env.RETELL_API_KEY,
): boolean {
  if (!apiKey || !signatureHeader) return false;

  const match = /^v=(\d+),d=(.*)$/.exec(signatureHeader.trim());
  if (!match) return false;

  const [, timestamp, providedDigest] = match;

  // Reject stale signatures (replay protection).
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > FIVE_MINUTES_MS) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", apiKey)
    .update(rawBody + timestamp)
    .digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(providedDigest);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Whether signature verification is enforced. Defaults to on. Set
 * RETELL_VERIFY_SIGNATURE=false to bypass for local contract testing where
 * payloads aren't signed.
 */
export function signatureRequired(): boolean {
  return process.env.RETELL_VERIFY_SIGNATURE !== "false";
}
