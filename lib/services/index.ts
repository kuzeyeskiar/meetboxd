import { LocalRepository } from "./local-repository";
import type { MeetboxdRepository } from "./repository";

export type { MeetboxdRepository } from "./repository";

/**
 * Choose the data backend.
 * Set `NEXT_PUBLIC_DATA_BACKEND=supabase` plus the Supabase URL/anon key to
 * switch from localStorage to Postgres. The Supabase client is loaded lazily,
 * so demo mode never ships it.
 */
export function isSupabaseConfigured(): boolean {
  return (
    process.env.NEXT_PUBLIC_DATA_BACKEND === "supabase" &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export async function createRepository(): Promise<MeetboxdRepository> {
  if (isSupabaseConfigured()) {
    const { SupabaseRepository } = await import("./supabase-repository");
    return new SupabaseRepository(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  }
  return new LocalRepository();
}
