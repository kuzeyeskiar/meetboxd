import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * One Supabase client per tab, shared by the repository and the /auth screen
 * so they see the same session. Only ever loaded (dynamically) when
 * `NEXT_PUBLIC_DATA_BACKEND=supabase` and both public env vars are set.
 */
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).");
  client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}

export const PORTRAIT_BUCKET = "portraits";

export interface AccountState {
  /** `guest` = anonymous session, `email` = a permanent user. */
  kind: "none" | "guest" | "email";
  email?: string;
  /** Email change pending confirmation (guest linking an address). */
  pendingEmail?: string;
  userId?: string;
}

export async function getAccount(): Promise<AccountState> {
  const { data } = await getSupabase().auth.getUser();
  const u = data.user;
  if (!u) return { kind: "none" };
  if (u.is_anonymous) return { kind: "guest", userId: u.id, pendingEmail: u.new_email ?? undefined };
  return { kind: "email", email: u.email ?? undefined, userId: u.id };
}

/** Magic link + 6-digit code in one email (Supabase sends both with the default template). */
export async function sendMagicLink(email: string, redirectTo: string): Promise<void> {
  const { error } = await getSupabase().auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: redirectTo } });
  if (error) throw error;
}

export async function verifyEmailCode(email: string, token: string): Promise<void> {
  const { error } = await getSupabase().auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
}

export async function continueAsGuest(): Promise<void> {
  const sb = getSupabase();
  const { data } = await sb.auth.getSession();
  if (data.session) return;
  const { error } = await sb.auth.signInAnonymously();
  if (error) throw error;
}

/** Turn the current guest into a permanent account (confirmation email; same user id, nothing is lost). */
export async function linkEmail(email: string, redirectTo: string): Promise<void> {
  const { error } = await getSupabase().auth.updateUser({ email }, { emailRedirectTo: redirectTo });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  await getSupabase().auth.signOut();
}
