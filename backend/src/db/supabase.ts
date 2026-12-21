import { createClient, SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export async function syncRecordToSupabase(table: string, id: string, row: Record<string, any>) {
  const sb = getSupabaseClient();
  if (!sb) return;
  try {
    const { error } = await sb.from(table).upsert({ id, ...row }, { onConflict: 'id' });
    if (error) {
      console.error(`[Supabase] upsert failed on ${table} (${id}):`, error.code || '', error.message);
    }
  } catch (err: any) {
    console.error(`[Supabase] upsert exception on ${table} (${id}):`, err?.message || err);
  }
}

export async function deleteRecordFromSupabase(table: string, id: string) {
  const sb = getSupabaseClient();
  if (!sb) return;
  try {
    const { error } = await sb.from(table).delete().eq('id', id);
    if (error) {
      console.error(`[Supabase] delete failed on ${table} (${id}):`, error.code || '', error.message);
    }
  } catch (err: any) {
    console.error(`[Supabase] delete exception on ${table} (${id}):`, err?.message || err);
  }
}

export async function fetchTableFromSupabase<T = any>(table: string): Promise<T[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];
  try {
    const { data, error } = await sb.from(table).select('payload');
    if (error) {
      console.error(`[Supabase] select failed on ${table}:`, error.code || '', error.message);
      return [];
    }
    if (!data) return [];
    return data.map((row: any) => row.payload).filter(Boolean) as T[];
  } catch (err: any) {
    console.error(`[Supabase] select exception on ${table}:`, err?.message || err);
    return [];
  }
}

export async function checkSupabaseHealth(): Promise<{
  connected: boolean;
  url?: string;
  error?: string;
  code?: string;
}> {
  const sb = getSupabaseClient();
  if (!sb) return { connected: false, error: 'Missing SUPABASE_URL or API key' };
  try {
    const { error } = await sb.from('fx_users').select('id').limit(1);
    if (error) {
      return {
        connected: false,
        url: process.env.SUPABASE_URL,
        error: error.message,
        code: error.code,
      };
    }
    return { connected: true, url: process.env.SUPABASE_URL };
  } catch (err: any) {
    return {
      connected: false,
      url: process.env.SUPABASE_URL,
      error: err?.message || String(err),
    };
  }
}

export async function pingSupabaseKeepAlive(): Promise<{ ok: boolean; timestamp: number; error?: string }> {
  const sb = getSupabaseClient();
  const timestamp = Date.now();
  if (!sb) return { ok: false, timestamp, error: 'Supabase not configured' };
  try {
    // Perform a lightweight read + heartbeat upsert to keep Supabase active
    const { error: readErr } = await sb.from('fx_users').select('id').limit(1);
    if (readErr) {
      console.error(`[SupabaseKeepAlive] Read failed:`, readErr.code || '', readErr.message);
      return { ok: false, timestamp, error: readErr.message };
    }
    const { error: upsertErr } = await sb.from('fx_audit_logs').upsert(
      {
        id: 'sys_keepalive_heartbeat',
        actor_id: 'system',
        action: 'SUPABASE_KEEPALIVE',
        payload: { timestamp, iso: new Date(timestamp).toISOString() },
        created_at: new Date(timestamp).toISOString(),
      },
      { onConflict: 'id' }
    );
    if (upsertErr) {
      console.error(`[SupabaseKeepAlive] Upsert failed:`, upsertErr.code || '', upsertErr.message);
      return { ok: false, timestamp, error: upsertErr.message };
    }
    console.log(`[SupabaseKeepAlive] Heartbeat sent at ${new Date(timestamp).toISOString()}`);
    return { ok: true, timestamp };
  } catch (err: any) {
    console.error(`[SupabaseKeepAlive] Exception:`, err?.message || err);
    return { ok: false, timestamp, error: err?.message || String(err) };
  }
}

export function startSupabaseKeepAlive() {
  const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
  pingSupabaseKeepAlive().catch(() => {});
  setInterval(() => {
    pingSupabaseKeepAlive().catch(() => {});
  }, TWELVE_HOURS_MS);
}
