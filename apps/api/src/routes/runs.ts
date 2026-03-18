import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { badRequest, notFound } from '../lib/errors.js';

export async function runRoutes(app: FastifyInstance) {
  // POST /runs — start a new run
  app.post('/runs', async (request: FastifyRequest) => {
    const body = request.body as Record<string, unknown>;
    if (!body.agent_id) throw badRequest('agent_id is required');

    // Verify agent belongs to org
    const { data: agent } = await app.supabaseAdmin
      .from('agents')
      .select('id, status')
      .eq('id', body.agent_id)
      .eq('org_id', request.user.org_id)
      .single();
    if (!agent) throw notFound('Agent not found');
    if (agent.status === 'paused') throw badRequest('Agent is paused');
    if (agent.status === 'deprecated') throw badRequest('Agent is deprecated');

    const { data: run, error } = await app.supabaseAdmin
      .from('runs')
      .insert({
        agent_id: body.agent_id,
        org_id: request.user.org_id,
        task: body.task || null,
        status: 'running',
        metadata: body.metadata || {},
      })
      .select()
      .single();
    if (error) throw badRequest(error.message);

    // Update agent last_active_at
    await app.supabaseAdmin
      .from('agents')
      .update({ last_active_at: new Date().toISOString() })
      .eq('id', body.agent_id);

    return run;
  });

  // GET /runs — list runs
  app.get('/runs', async (request: FastifyRequest) => {
    const query = request.query as Record<string, string>;
    const page = parseInt(query.page || '1');
    const limit = parseInt(query.limit || '20');
    const offset = (page - 1) * limit;

    let q = app.supabaseAdmin
      .from('runs')
      .select('*, agents!inner(name, slug)', { count: 'exact' })
      .eq('org_id', request.user.org_id)
      .order('started_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (query.agent_id) q = q.eq('agent_id', query.agent_id);
    if (query.status) q = q.eq('status', query.status);
    if (query.date_from) q = q.gte('started_at', query.date_from);
    if (query.date_to) q = q.lte('started_at', query.date_to);

    const { data, count, error } = await q;
    if (error) throw badRequest(error.message);

    return { data: data || [], total: count || 0, page, limit, has_more: (count || 0) > offset + limit };
  });

  // GET /runs/live — SSE stream
  app.get('/runs/live', async (request: FastifyRequest, reply: FastifyReply) => {
    reply.hijack();
    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    });

    const orgId = request.user.org_id;
    const channel = app.supabaseAdmin.channel(`runs:${orgId}`);

    channel
      .on('postgres_changes', { event: '*', schema: 'public', table: 'runs', filter: `org_id=eq.${orgId}` },
        (payload) => {
          reply.raw.write(`data: ${JSON.stringify({ type: 'run', payload })}\n\n`);
        })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'actions', filter: `org_id=eq.${orgId}` },
        (payload) => {
          reply.raw.write(`data: ${JSON.stringify({ type: 'action', payload })}\n\n`);
        })
      .subscribe();

    // Keep alive
    const heartbeat = setInterval(() => {
      reply.raw.write(': heartbeat\n\n');
    }, 15000);

    request.raw.on('close', () => {
      clearInterval(heartbeat);
      channel.unsubscribe();
    });
  });

  // GET /runs/:runId
  app.get('/runs/:runId', async (request: FastifyRequest) => {
    const { runId } = request.params as { runId: string };

    const { data: run } = await app.supabaseAdmin
      .from('runs')
      .select('*, agents(name, slug)')
      .eq('id', runId)
      .eq('org_id', request.user.org_id)
      .single();
    if (!run) throw notFound('Run not found');

    const { data: actions } = await app.supabaseAdmin
      .from('actions')
      .select('*')
      .eq('run_id', runId)
      .order('timestamp');

    return { ...run, actions: actions || [] };
  });

  // POST /runs/:runId/actions — log an action
  app.post('/runs/:runId/actions', async (request: FastifyRequest) => {
    const { runId } = request.params as { runId: string };
    const body = request.body as Record<string, unknown>;

    // Verify run belongs to org and is running
    const { data: run } = await app.supabaseAdmin
      .from('runs')
      .select('id, agent_id, status')
      .eq('id', runId)
      .eq('org_id', request.user.org_id)
      .single();
    if (!run) throw notFound('Run not found');
    if (run.status !== 'running') throw badRequest('Run is not active');

    const { data: action, error } = await app.supabaseAdmin
      .from('actions')
      .insert({
        run_id: runId,
        agent_id: run.agent_id,
        org_id: request.user.org_id,
        type: body.type || 'custom',
        description: body.description || null,
        target: body.target || null,
        cost_usd: body.cost_usd || 0,
        metadata: body.metadata || {},
      })
      .select()
      .single();
    if (error) throw badRequest(error.message);
    return action;
  });

  // POST /runs/:runId/complete
  app.post('/runs/:runId/complete', async (request: FastifyRequest) => {
    const { runId } = request.params as { runId: string };
    const body = request.body as Record<string, unknown>;

    const completedAt = new Date();
    const { data: run } = await app.supabaseAdmin
      .from('runs')
      .select('started_at, status')
      .eq('id', runId)
      .eq('org_id', request.user.org_id)
      .single();
    if (!run) throw notFound('Run not found');
    if (run.status !== 'running') throw badRequest(`Cannot complete a run with status '${run.status}'`);

    const durationMs = completedAt.getTime() - new Date(run.started_at).getTime();

    const { data, error } = await app.supabaseAdmin
      .from('runs')
      .update({
        status: 'success',
        completed_at: completedAt.toISOString(),
        duration_ms: durationMs,
        token_input: body.token_input ?? undefined,
        token_output: body.token_output ?? undefined,
        cost_llm_usd: body.cost_llm_usd ?? undefined,
        cost_external_usd: body.cost_external_usd ?? undefined,
        metadata: body.metadata ?? undefined,
      })
      .eq('id', runId)
      .select()
      .single();
    if (error) throw badRequest(error.message);
    return data;
  });

  // POST /runs/:runId/fail
  app.post('/runs/:runId/fail', async (request: FastifyRequest) => {
    const { runId } = request.params as { runId: string };
    const body = request.body as Record<string, unknown>;

    const completedAt = new Date();
    const { data: run } = await app.supabaseAdmin
      .from('runs')
      .select('started_at, status')
      .eq('id', runId)
      .eq('org_id', request.user.org_id)
      .single();
    if (!run) throw notFound('Run not found');
    if (run.status !== 'running') throw badRequest(`Cannot fail a run with status '${run.status}'`);

    const durationMs = completedAt.getTime() - new Date(run.started_at).getTime();

    const { data, error } = await app.supabaseAdmin
      .from('runs')
      .update({
        status: 'failed',
        completed_at: completedAt.toISOString(),
        duration_ms: durationMs,
        error_message: (body.error_message as string) || 'Unknown error',
        token_input: body.token_input ?? undefined,
        token_output: body.token_output ?? undefined,
        cost_llm_usd: body.cost_llm_usd ?? undefined,
      })
      .eq('id', runId)
      .select()
      .single();
    if (error) throw badRequest(error.message);
    return data;
  });
}
