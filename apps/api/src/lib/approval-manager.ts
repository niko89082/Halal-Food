import type { SupabaseClient } from '@supabase/supabase-js';
import type { ApprovalRequest, ApprovalStatus } from '@warden/shared';

const DEFAULT_EXPIRY_MINUTES = 15;

interface CreateApprovalData {
  permission_id: string;
  run_id: string;
  agent_id: string;
  org_id: string;
  resource: string;
  action: string;
  context?: Record<string, unknown>;
}

export async function createApproval(
  supabase: SupabaseClient,
  data: CreateApprovalData,
): Promise<ApprovalRequest> {
  const expiresAt = new Date(
    Date.now() + DEFAULT_EXPIRY_MINUTES * 60 * 1000,
  ).toISOString();

  const { data: approval, error } = await supabase
    .from('approval_requests')
    .insert({
      permission_id: data.permission_id,
      run_id: data.run_id,
      agent_id: data.agent_id,
      org_id: data.org_id,
      resource: data.resource,
      action: data.action,
      status: 'pending',
      expires_at: expiresAt,
      context: data.context ?? {},
    })
    .select()
    .single();

  if (error) throw error;
  return approval as ApprovalRequest;
}

export async function resolveApproval(
  supabase: SupabaseClient,
  approvalId: string,
  decision: 'approved' | 'rejected',
  decidedBy: string,
): Promise<ApprovalRequest> {
  const { data: existing, error: fetchError } = await supabase
    .from('approval_requests')
    .select()
    .eq('id', approvalId)
    .single();

  if (fetchError || !existing) {
    throw new Error('Approval request not found');
  }

  if (existing.status !== 'pending') {
    throw new Error(`Approval already resolved with status: ${existing.status}`);
  }

  if (existing.expires_at && new Date(existing.expires_at) < new Date()) {
    await supabase
      .from('approval_requests')
      .update({ status: 'expired' as ApprovalStatus })
      .eq('id', approvalId);
    throw new Error('Approval request has expired');
  }

  const { data: updated, error } = await supabase
    .from('approval_requests')
    .update({
      status: decision as ApprovalStatus,
      decided_by: decidedBy,
      decided_at: new Date().toISOString(),
    })
    .eq('id', approvalId)
    .select()
    .single();

  if (error) throw error;
  return updated as ApprovalRequest;
}

export async function getExpiredApprovals(
  supabase: SupabaseClient,
): Promise<ApprovalRequest[]> {
  const { data, error } = await supabase
    .from('approval_requests')
    .select()
    .eq('status', 'pending')
    .lt('expires_at', new Date().toISOString());

  if (error) throw error;
  return (data ?? []) as ApprovalRequest[];
}
