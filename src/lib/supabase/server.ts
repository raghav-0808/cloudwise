import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DatabaseError } from "./types.ts";

/**
 * Creates a stateless Supabase PostgreSQL client using environment variables.
 *
 * Security rules:
 * - ZERO hardcoded credentials anywhere in source code.
 * - Prefers server-only SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY when
 *   configured in the deployment environment (never prefixed with NEXT_PUBLIC_).
 * - Otherwise uses NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (governed by RLS policies).
 * - Disables session persistence so the Next.js server stays strictly stateless.
 */
export function getSupabaseServerClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new DatabaseError(
      "Supabase environment variables are missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local (or Vercel Environment Variables).",
      500,
      "MISSING_SUPABASE_ENV"
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
