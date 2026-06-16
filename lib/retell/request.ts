import { NextResponse } from "next/server";
import { signatureRequired, verifyRetellSignature } from "@/lib/retell/verify";

type ReadResult =
  | { ok: true; json: unknown }
  | { ok: false; response: NextResponse };

// Reads the raw body, verifies the Retell signature (unless disabled), and
// parses JSON. Shared by the webhook and custom-function routes.
export async function readVerifiedRetellBody(
  request: Request,
): Promise<ReadResult> {
  const rawBody = await request.text();
  const signature = request.headers.get("x-retell-signature");

  if (signatureRequired() && !verifyRetellSignature(rawBody, signature)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 },
      ),
    };
  }

  try {
    return { ok: true, json: JSON.parse(rawBody) };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid JSON" }, { status: 400 }),
    };
  }
}
