import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/**
 * Browser Supabase client. The session lives in this browser's storage;
 * row-level security in the database keeps each user to their own splits.
 * Null until the two env vars in .env.local are set.
 */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
