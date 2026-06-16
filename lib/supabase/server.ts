import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db.types";

// Read-only public client used by Server Components to render the dashboard,
// conversations, and calendar. There is no auth in this app, so the anon key is
// sufficient and RLS policies allow public reads.
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY",
    );
  }

  return createClient<Database>(url, anonKey, {
    auth: { persistSession: false },
  });
}
