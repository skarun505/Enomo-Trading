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
    await sb.from(table).upsert({ id, ...row }, { onConflict: 'id' });
  } catch {
    // Graceful no-op if schema not yet applied or offline
  }
}

export async function deleteRecordFromSupabase(table: string, id: string) {
  const sb = getSupabaseClient();
  if (!sb) return;
  try {
    await sb.from(table).delete().eq('id', id);
  } catch {
    // Graceful no-op
  }
}

export async function fetchTableFromSupabase<T = any>(table: string): Promise<T[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];
  try {
    const { data, error } = await sb.from(table).select('payload');
    if (error || !data) return [];
    return data.map((row: any) => row.payload).filter(Boolean) as T[];
  } catch {
    return [];
  }
}

export async function checkSupabaseHealth(): Promise<{ connected: boolean; url?: string }> {
  const sb = getSupabaseClient();
  if (!sb) return { connected: false };
  try {
    const { error } = await sb.from('fx_users').select('id').limit(1);
    if (!error || error.code === '42P01' || error.message?.includes('does not exist')) {
      return { connected: true, url: process.env.SUPABASE_URL };
    }
    return { connected: true, url: process.env.SUPABASE_URL };
  } catch {
    return { connected: false };
  }
}

export async function pingSupabaseKeepAlive(): Promise<{ ok: boolean; timestamp: number }> {
  const sb = getSupabaseClient();
  const timestamp = Date.now();
  if (!sb) return { ok: false, timestamp };
  try {
    // Perform a lightweight read + heartbeat upsert to keep Supabase active
    await sb.from('fx_users').select('id').limit(1);
    await sb.from('fx_audit_logs').upsert(
      {
        id: 'sys_keepalive_heartbeat',
        actor_id: 'system',
        action: 'SUPABASE_KEEPALIVE',
        payload: { timestamp, iso: new Date(timestamp).toISOString() },
        created_at: new Date(timestamp).toISOString(),
      },
      { onConflict: 'id' }
    );
    console.log(`[SupabaseKeepAlive] Heartbeat sent at ${new Date(timestamp).toISOString()}`);
    return { ok: true, timestamp };
  } catch {
    return { ok: false, timestamp };
  }
}

export function startSupabaseKeepAlive() {
  const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
  pingSupabaseKeepAlive().catch(() => {});
  setInterval(() => {
    pingSupabaseKeepAlive().catch(() => {});
  }, TWELVE_HOURS_MS);
}
