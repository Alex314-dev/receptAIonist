-- Add the catch-all 'other' call category for calls that match none of the
-- predefined categories. Run in the Supabase SQL editor (or via `supabase db push`).
-- Idempotent: skips if the value already exists.
alter type call_category add value if not exists 'other';
