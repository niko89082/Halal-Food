import { Worker } from 'bullmq';
import { createClient } from '@supabase/supabase-js';
import { evaluateAgentDown, evaluateErrorRate, evaluateCostSpike } from '../lib/alert-rules.js';

const connection = process.env.REDIS_URL ? { url: process.env.REDIS_URL } : undefined;

export function startAlertEvaluator() {
  if (!connection) {
    console.warn('REDIS_URL not set — alert evaluator disabled');
    return;
  }

  const supabase = createClient(
    process.env.SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  const worker = new Worker('alert-evaluation', async (job) => {
    const { org_id } = job.data;

    const { data: rules } = await supabase
      .from('alert_rules')
      .select('*')
      .eq('org_id', org_id)
      .eq('enabled', true);

    if (!rules || rules.length === 0) return;

    for (const rule of rules) {
      let result: { triggered: boolean; message: string; severity: string } | null = null;

      if (rule.type === 'agent_down') {
        const { data: agents } = await supabase.from('agents').select('id, name, last_active_at, status')
          .eq('org_id', org_id).eq('status', 'active');
        result = evaluateAgentDown(agents || [], rule.config);
      } else if (rule.type === 'error_rate') {
        const since = new Date(Date.now() - (rule.config.window_minutes || 60) * 60000).toISOString();
        let q = supabase.from('runs').select('status').eq('org_id', org_id).gte('started_at', since);
        if (rule.agent_id) q = q.eq('agent_id', rule.agent_id);
        const { data: runs } = await q;
        result = evaluateErrorRate(runs || [], rule.config);
      } else if (rule.type === 'cost_spike') {
        const today = new Date();
        const dayAgo = new Date(today.getTime() - 86400000).toISOString();
        const weekAgo = new Date(today.getTime() - 7 * 86400000).toISOString();
        let q1 = supabase.from('runs').select('cost_llm_usd, cost_external_usd').eq('org_id', org_id).gte('started_at', dayAgo);
        let q2 = supabase.from('runs').select('cost_llm_usd, cost_external_usd').eq('org_id', org_id).gte('started_at', weekAgo).lt('started_at', dayAgo);
        if (rule.agent_id) { q1 = q1.eq('agent_id', rule.agent_id); q2 = q2.eq('agent_id', rule.agent_id); }
        const [{ data: recent }, { data: previous }] = await Promise.all([q1, q2]);
        result = evaluateCostSpike(recent || [], previous || [], rule.config);
      }

      if (result?.triggered) {
        await supabase.from('alert_events').insert({
          rule_id: rule.id,
          org_id: org_id,
          agent_id: rule.agent_id,
          severity: result.severity,
          message: result.message,
          details: { rule_name: rule.name, rule_type: rule.type },
        });
      }
    }
  }, { connection });

  return worker;
}
