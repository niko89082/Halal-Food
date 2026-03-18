import type { FastifyInstance, FastifyRequest } from 'fastify';
import { badRequest, notFound } from '../lib/errors.js';
import { evaluatePermission } from '../lib/permission-engine.js';
import type { Permission } from '@warden/shared';

export async function permissionRoutes(app: FastifyInstance) {
  // GET /agents/:agentId/permissions
  app.get('/agents/:agentId/permissions', async (request: FastifyRequest) => {
    const { agentId } = request.params as { agentId: string };
    const { data } = await app.supabaseAdmin
      .from('permissions')
      .select('*')
      .eq('agent_id', agentId)
      .eq('org_id', request.user.org_id)
      .order('created_at');
    return { data: data || [] };
  });

  // POST /agents/:agentId/permissions
  app.post('/agents/:agentId/permissions', async (request: FastifyRequest) => {
    const { agentId } = request.params as { agentId: string };
    const body = request.body as Record<string, unknown>;
    if (!body.resource || !body.action) throw badRequest('resource and action are required');

    const { data, error } = await app.supabaseAdmin
      .from('permissions')
      .insert({
        agent_id: agentId,
        org_id: request.user.org_id,
        resource: body.resource,
        action: body.action,
        effect: body.effect || 'allow',
        requires_approval: body.requires_approval || false,
        approval_channel: body.approval_channel || null,
        created_by: request.user.type === 'jwt' ? request.user.id : null,
      })
      .select()
      .single();
    if (error) throw badRequest(error.message);
    return data;
  });

  // PUT /agents/:agentId/permissions/:permId
  app.put('/agents/:agentId/permissions/:permId', async (request: FastifyRequest) => {
    const { agentId, permId } = request.params as { agentId: string; permId: string };
    const body = request.body as Record<string, unknown>;

    const { data, error } = await app.supabaseAdmin
      .from('permissions')
      .update(body)
      .eq('id', permId)
      .eq('agent_id', agentId)
      .eq('org_id', request.user.org_id)
      .select()
      .single();
    if (error || !data) throw notFound('Permission not found');
    return data;
  });

  // DELETE /agents/:agentId/permissions/:permId
  app.delete('/agents/:agentId/permissions/:permId', async (request: FastifyRequest) => {
    const { agentId, permId } = request.params as { agentId: string; permId: string };
    await app.supabaseAdmin
      .from('permissions')
      .delete()
      .eq('id', permId)
      .eq('agent_id', agentId)
      .eq('org_id', request.user.org_id);
    return { message: 'Permission deleted' };
  });

  // POST /check — runtime permission check (spec: POST /v1/check)
  app.post('/check', async (request: FastifyRequest) => {
    const body = request.body as { agent_id: string; resource: string; action: string; run_id?: string };
    if (!body.agent_id || !body.resource || !body.action) {
      throw badRequest('agent_id, resource, and action are required');
    }

    const { data: permissions } = await app.supabaseAdmin
      .from('permissions')
      .select('*')
      .eq('agent_id', body.agent_id)
      .eq('org_id', request.user.org_id);

    const result = evaluatePermission(
      (permissions || []) as Permission[],
      body.resource,
      body.action,
    );

    // If requires approval, create an approval request
    let approvalId: string | undefined;
    if (result.requires_approval) {
      const { data: approval } = await app.supabaseAdmin
        .from('approval_requests')
        .insert({
          permission_id: result.matching_rule?.id,
          run_id: body.run_id || null,
          agent_id: body.agent_id,
          org_id: request.user.org_id,
          resource: body.resource,
          action: body.action,
          expires_at: new Date(Date.now() + 15 * 60000).toISOString(),
        })
        .select()
        .single();
      approvalId = approval?.id;
    }

    // Spec response: { effect: 'allow' | 'deny' | 'require_approval' }
    let effect: 'allow' | 'deny' | 'require_approval';
    if (!result.allowed) {
      effect = 'deny';
    } else if (result.requires_approval) {
      effect = 'require_approval';
    } else {
      effect = 'allow';
    }

    return {
      effect,
      approval_id: approvalId,
      reason: result.reason,
    };
  });
}
