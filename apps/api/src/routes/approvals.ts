import type { FastifyInstance, FastifyRequest } from 'fastify';
import { notFound, badRequest } from '../lib/errors.js';

export async function approvalRoutes(app: FastifyInstance) {
  // GET /approvals
  app.get('/approvals', async (request: FastifyRequest) => {
    const query = request.query as Record<string, string>;
    const status = query.status || 'pending';

    const { data } = await app.supabaseAdmin
      .from('approval_requests')
      .select('*, agents(name)')
      .eq('org_id', request.user.org_id)
      .eq('status', status)
      .order('created_at', { ascending: false });
    return { data: data || [] };
  });

  // GET /approvals/:approvalId
  app.get('/approvals/:approvalId', async (request: FastifyRequest) => {
    const { approvalId } = request.params as { approvalId: string };
    const { data } = await app.supabaseAdmin
      .from('approval_requests')
      .select('*, agents(name)')
      .eq('id', approvalId)
      .eq('org_id', request.user.org_id)
      .single();
    if (!data) throw notFound('Approval not found');
    return data;
  });

  // POST /approvals/:approvalId/approve
  app.post('/approvals/:approvalId/approve', async (request: FastifyRequest) => {
    const { approvalId } = request.params as { approvalId: string };
    const { data, error } = await app.supabaseAdmin
      .from('approval_requests')
      .update({
        status: 'approved',
        decided_by: request.user.type === 'jwt' ? request.user.id : null,
        decided_at: new Date().toISOString(),
      })
      .eq('id', approvalId)
      .eq('org_id', request.user.org_id)
      .eq('status', 'pending')
      .select()
      .single();
    if (error || !data) throw notFound('Approval not found or already decided');
    return data;
  });

  // POST /approvals/:approvalId/reject
  app.post('/approvals/:approvalId/reject', async (request: FastifyRequest) => {
    const { approvalId } = request.params as { approvalId: string };
    const { data, error } = await app.supabaseAdmin
      .from('approval_requests')
      .update({
        status: 'rejected',
        decided_by: request.user.type === 'jwt' ? request.user.id : null,
        decided_at: new Date().toISOString(),
      })
      .eq('id', approvalId)
      .eq('org_id', request.user.org_id)
      .eq('status', 'pending')
      .select()
      .single();
    if (error || !data) throw notFound('Approval not found or already decided');
    return data;
  });
}
