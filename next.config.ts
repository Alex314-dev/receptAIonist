import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pin the workspace root to this project; a parent lockfile in $HOME would
  // otherwise be inferred as the root.
  turbopack: {
    root: path.resolve(__dirname),
  },
  // Cache the client-side Router Cache payload for dynamic pages, so navigating
  // back to Conversations/Appointments within the window reuses the already-
  // fetched data instead of re-hitting the server and Supabase. Appointment
  // edits/deletes stay immediate via router.refresh() in AppointmentsManager.
  experimental: {
    staleTimes: {
      dynamic: 300, // seconds
    },
  },
};

export default nextConfig;
