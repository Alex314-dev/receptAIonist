import { NextResponse } from "next/server";
import { shopSettingsSchema } from "@/lib/validation/settings";
import { writeSettings } from "@/lib/settings-store";

// Dashboard settings form posts here. Persists shop name, address, hours, and
// pricing to the local JSON file. Unauthenticated, like the rest of this
// single-shop internal tool (see CLAUDE.md "No authentication").
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = shopSettingsSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    await writeSettings(parsed.data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
