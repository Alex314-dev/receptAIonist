import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_SETTINGS, type ShopSettings } from "@/lib/settings";
import { shopSettingsSchema } from "@/lib/validation/settings";

// Server-only persistence for shop settings. Stored as a JSON file on disk
// (data/shop-settings.json) rather than in Supabase — settings are read live by
// the dashboard and the Retell `get_shop_info` function. Assumes a long-lived
// server filesystem; an ephemeral serverless FS would not persist writes.

const SETTINGS_DIR = path.join(process.cwd(), "data");
const SETTINGS_PATH = path.join(SETTINGS_DIR, "shop-settings.json");

/** Reads settings from disk; falls back to DEFAULT_SETTINGS if missing/invalid. */
export async function readSettings(): Promise<ShopSettings> {
  try {
    const raw = await readFile(SETTINGS_PATH, "utf8");
    const parsed = shopSettingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Persists settings to disk, creating the data directory if needed. */
export async function writeSettings(settings: ShopSettings): Promise<void> {
  await mkdir(SETTINGS_DIR, { recursive: true });
  await writeFile(SETTINGS_PATH, JSON.stringify(settings, null, 2) + "\n", "utf8");
}
