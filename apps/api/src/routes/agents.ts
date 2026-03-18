import type { FastifyInstance, FastifyRequest } from 'fastify';
import { badRequest, notFound, conflict } from '../lib/errors.js';

export async function agentRoutes(app: FastifyInstance) {
  // GET /agents
  app.get('/agents', async (request: FastifyRequest) => {
    const query = request.query as Record<string, string>;
    const page = parseInt(query.page || '1');
    const limit = parseInt(query.limit || '20');
    const offset = (page - 1) * limit;

    let q = app.supabaseAdmin
      .from('agents')
      .select('*', { count: 'exact' })
      .eq('org_id', request.user.org_id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (query.status) q = q.eq('status', query.status);
    if (query.team_id) q = q.eq('team_id', query.team_id);
    if (query.search) q = q.or(`name.ilike.%${query.search}%,slug.ilike.%${query.search}%`);
    if (query.tags) q = q.overlaps('tags', query.tags.split(','));

    const { data, count, error } = await q;
    if (error) throw badRequest(error.message);

    return { data: data || [], total: count || 0, page, limit, has_more: (count || 0) > offset + limit };
  });

  // POST /agents
  app.post('/agents', async (request: FastifyRequest) => {
    const body = request.body as Record<string, unknown>;
    if (!body.name) throw badRequest('name is required');

    const slug = (body.slug as string) || (body.name as string).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const { data, error } = await app.supabaseAdmin
      .from('agents')
      .insert({
        org_id: request.user.org_id,
        name: body.name,
        slug,
        model: body.model || null,
        framework: body.framework || null,
        team_id: body.team_id || null,
        owner_id: body.owner_id || null,
        integration_type: body.integration_type || 'sdk',
        description: body.description || null,
        tags: body.tags || [],
        spend_limit_monthly: body.spend_limit_monthly || null,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') throw conflict('Agent with this slug already exists in your org');
      throw badRequest(error.message);
    }
    return data;
  });

  // GET /agents/:agentId
  app.get('/agents/:agentId', async (request: FastifyRequest) => {
    const { agentId } = request.params as { agentId: string };

    const { data: agent } = await app.supabaseAdmin
      .from('agents')
      .select('*')
      .eq('id', agentId)
      .eq('org_id', request.user.org_id)
      .single();
    if (!agent) throw notFound('Agent not found');

    // Get metrics
    const { count: totalRuns } = await app.supabaseAdmin
      .from('runs').select('*', { count: 'exact', head: true })
      .eq('agent_id', agentId);

    const { count: successRuns } = await app.supabaseAdmin
      .from('runs').select('*', { count: 'exact', head: true })
      .eq('agent_id', agentId).eq('status', 'success');

    const { data: costData } = await app.supabaseAdmin
      .from('runs').select('cost_llm_usd, cost_external_usd')
      .eq('agent_id', agentId);

    const totalCost = (costData || []).reduce((sum, r) => sum + Number(r.cost_llm_usd) + Number(r.cost_external_usd), 0);

    return {
      ...agent,
      metrics: {
        total_runs: totalRuns || 0,
        success_rate: totalRuns ? ((successRuns || 0) / totalRuns * 100).toFixed(1) : 0,
        total_cost: totalCost,
      },
    };
  });

  // PATCH /agents/:agentId
  app.patch('/agents/:agentId', async (request: FastifyRequest) => {
    const { agentId } = request.params as { agentId: string };
    const body = request.body as Record<string, unknown>;

    const { data, error } = await app.supabaseAdmin
      .from('agents')
      .update(body)
      .eq('id', agentId)
      .eq('org_id', request.user.org_id)
      .select()
      .single();
    if (error || !data) throw notFound('Agent not found');
    return data;
  });

  // DELETE /agents/:agentId
  app.delete('/agents/:agentId', async (request: FastifyRequest) => {
    const { agentId } = request.params as { agentId: string };

    const { data } = await app.supabaseAdmin
      .from('agents')
      .update({ status: 'deprecated' })
      .eq('id', agentId)
      .eq('org_id', request.user.org_id)
      .select()
      .single();
    if (!data) throw notFound('Agent not found');
    return { message: 'Agent deprecated' };
  });

  // GET /agents/:agentId/metrics
  app.get('/agents/:agentId/metrics', async (request: FastifyRequest) => {
    const { agentId } = request.params as { agentId: string };
    const now = new Date();
    const day = new Date(now.getTime() - 86400000).toISOString();
    const week = new Date(now.getTime() - 7 * 86400000).toISOString();
    const month = new Date(now.getTime() - 30 * 86400000).toISOString();

    const [r24h, r7d, r30d, successAll, allRuns, costRuns, durationRuns] = await Promise.all([
      app.supabaseAdmin.from('runs').select('*', { count: 'exact', head: true }).eq('agent_id', agentId).gte('started_at', day),
      app.supabaseAdmin.from('runs').select('*', { count: 'exact', head: true }).eq('agent_id', agentId).gte('started_at', week),
      app.supabaseAdmin.from('runs').select('*', { count: 'exact', head: true }).eq('agent_id', agentId).gte('started_at', month),
      app.supabaseAdmin.from('runs').select('*', { count: 'exact', head: true }).eq('agent_id', agentId).eq('status', 'success'),
      app.supabaseAdmin.from('runs').select('*', { count: 'exact', head: true }).eq('agent_id', agentId),
      app.supabaseAdmin.from('runs').select('cost_llm_usd, cost_external_usd').eq('agent_id', agentId).gte('started_at', month),
      app.supabaseAdmin.from('runs').select('duration_ms').eq('agent_id', agentId).not('duration_ms', 'is', null),
    ]);

    const totalCost = (costRuns.data || []).reduce((s, r) => s + Number(r.cost_llm_usd) + Number(r.cost_external_usd), 0);
    const avgDuration = (durationRuns.data || []).length > 0
      ? (durationRuns.data || []).reduce((s, r) => s + (r.duration_ms || 0), 0) / durationRuns.data!.length
      : 0;

    return {
      runs_24h: r24h.count || 0,
      runs_7d: r7d.count || 0,
      runs_30d: r30d.count || 0,
      success_rate: allRuns.count ? ((successAll.count || 0) / allRuns.count * 100) : 0,
      avg_duration_ms: Math.round(avgDuration),
      total_cost_mtd: totalCost,
    };
  });
}
