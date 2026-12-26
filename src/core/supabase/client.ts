import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type Client = SupabaseClient;

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(url && publishableKey);

let client: Client | null = null;

/** Single browser client. Only the publishable key is ever read here. */
export function getClient(): Client {
  if (!url || !publishableKey) throw new Error('supabase_not_configured');
  client ??= createClient(url, publishableKey);
  return client;
}
