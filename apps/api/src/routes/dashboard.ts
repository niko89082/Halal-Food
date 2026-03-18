import type { FastifyInstance, FastifyRequest } from 'fastify';

export async function dashboardRoutes(app: FastifyInstance) {
  // GET /dashboard/overview
  app.get('/overview', async (request: FastifyRequest) => {
    const orgId = request.user.org_id;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const weekAgo = new Date(now.getTime() - 7 * 86400000).toISOString();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [agents, activeAgents, runsToday, runsWeek, activeRuns, failedToday, failedWeek, costMonth] = await Promise.all([
      app.supabaseAdmin.from('agents').select('*', { count: 'exact', head: true }).eq('org_id', orgId).neq('status', 'deprecated'),
      app.supabaseAdmin.from('agents').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('status', 'active'),
      app.supabaseAdmin.from('runs').select('*', { count: 'exact', head: true }).eq('org_id', orgId).gte('started_at', todayStart),
      app.supabaseAdmin.from('runs').select('*', { count: 'exact', head: true }).eq('org_id', orgId).gte('started_at', weekAgo),
      app.supabaseAdmin.from('runs').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('status', 'running'),
      app.supabaseAdmin.from('runs').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('status', 'failed').gte('started_at', todayStart),
      app.supabaseAdmin.from('runs').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('status', 'failed').gte('started_at', weekAgo),
      app.supabaseAdmin.from('runs').select('cost_llm_usd, cost_external_usd').eq('org_id', orgId).gte('started_at', monthStart),
    ]);

    const totalCostMtd = (costMonth.data || []).reduce((s, r) => s + Number(r.cost_llm_usd) + Number(r.cost_external_usd), 0);
    const successRate7d = (runsWeek.count || 0) > 0
      ? (((runsWeek.count || 0) - (failedWeek.count || 0)) / (runsWeek.count || 1)) * 100
      : 100;

    return {
      total_agents: agents.count || 0,
      active_agents: activeAgents.count || 0,
      runs_today: runsToday.count || 0,
      runs_this_week: runsWeek.count || 0,
      active_runs: activeRuns.count || 0,
      success_rate_7d: Math.round(successRate7d * 10) / 10,
      total_cost_mtd: Math.round(totalCostMtd * 100) / 100,
      error_rate_24h: (runsToday.count || 0) > 0
        ? Math.round(((failedToday.count || 0) / (runsToday.count || 1)) * 100 * 10) / 10
        : 0,
    };
  });

  // GET /dashboard/cost-breakdown
  app.get('/cost-breakdown', async (request: FastifyRequest) => {
    const orgId = request.user.org_id;
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

    const { data: runs } = await app.supabaseAdmin
      .from('runs')
      .select('agent_id, cost_llm_usd, cost_external_usd, started_at, agents(name)')
      .eq('org_id', orgId)
      .gte('started_at', monthStart)
      .order('started_at');

    // Group by agent
    const byAgent: Record<string, { name: string; cost: number }> = {};
    for (const run of runs || []) {
      const agentId = run.agent_id;
      if (!byAgent[agentId]) {
        byAgent[agentId] = { name: (run as any).agents?.name || agentId, cost: 0 };
      }
      byAgent[agentId].cost += Number(run.cost_llm_usd) + Number(run.cost_external_usd);
    }

    return {
      by_agent: Object.entries(byAgent).map(([id, v]) => ({ agent_id: id, name: v.name, cost: Math.round(v.cost * 100) / 100 })),
    };
  });
}
