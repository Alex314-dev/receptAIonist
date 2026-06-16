// Hand-written types mirroring supabase/migrations/0001_init.sql.
// If you wire up the Supabase CLI you can replace this with
// `supabase gen types typescript`.
import type { CallCategory } from "@/lib/categories";

export type Call = {
  id: string;
  retell_call_id: string;
  category: CallCategory | null;
  summary: string | null;
  transcript: TranscriptTurn[] | null;
  from_number: string | null;
  started_at: string | null; // ISO timestamptz
  ended_at: string | null;
  duration_sec: number | null;
  created_at: string;
};

export type TranscriptTurn = {
  role: "agent" | "user";
  content: string;
};

export type Appointment = {
  id: string;
  call_id: string | null;
  retell_call_id: string | null;
  category: CallCategory;
  appt_date: string; // YYYY-MM-DD
  customer_name: string | null;
  customer_phone: string | null;
  notes: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      calls: {
        Row: Call;
        // Only retell_call_id is required; everything else is nullable or
        // carries a DB default.
        Insert: { retell_call_id: string } & Partial<Call>;
        Update: Partial<Call>;
        Relationships: [];
      };
      appointments: {
        Row: Appointment;
        // category + appt_date are required; the rest are nullable/defaulted.
        Insert: { category: CallCategory; appt_date: string } & Partial<Appointment>;
        Update: Partial<Appointment>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: {
      call_category: CallCategory;
    };
    CompositeTypes: Record<never, never>;
  };
};
