import { NextResponse } from "next/server";
import { readVerifiedRetellBody } from "@/lib/retell/request";
import { readSettings } from "@/lib/settings-store";
import { describeForAgent } from "@/lib/settings";

// Custom function the agent calls for "store information" intents (hours,
// location, pricing). Reads the live shop settings so callers always hear the
// current details instead of facts baked into the agent prompt. Takes no args.
export async function POST(request: Request) {
  const body = await readVerifiedRetellBody(request);
  if (!body.ok) return body.response;

  const settings = await readSettings();
  return NextResponse.json(describeForAgent(settings));
}
