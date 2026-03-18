import type { SupabaseClient } from '@supabase/supabase-js';

interface AuditEntry {
  org_id: string;
  actor_type: 'user' | 'agent' | 'system';
  actor_id: string;
  event: string;
  resource_type: string;
  resource_id?: string;
  details?: Record<string, unknown>;
  ip_address?: string;
}

export async function logAudit(
  supabase: SupabaseClient,
  entry: AuditEntry,
): Promise<void> {
  const { error } = await supabase.from('audit_logs').insert({
    org_id: entry.org_id,
    actor_type: entry.actor_type,
    actor_id: entry.actor_id,
    event: entry.event,
    resource_type: entry.resource_type,
    resource_id: entry.resource_id ?? null,
    details: entry.details ?? {},
    ip_address: entry.ip_address ?? null,
  });

  if (error) {
    console.error('[warden] Failed to write audit log:', error.message);
  }
}
