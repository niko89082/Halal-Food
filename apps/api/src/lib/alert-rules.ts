export interface AlertEvalResult {
  triggered: boolean;
  message: string;
  severity: string;
}

export function evaluateAgentDown(
  agents: Array<{ id: string; name: string; last_active_at: string | null; status: string }>,
  config: Record<string, unknown>,
): AlertEvalResult {
  const thresholdMinutes = (config.threshold_minutes as number) || 30;
  const now = Date.now();
  const thresholdMs = thresholdMinutes * 60 * 1000;

  const downAgents = agents.filter((agent) => {
    if (agent.status === 'deprecated' || agent.status === 'paused') return false;
    if (!agent.last_active_at) return true;
    return now - new Date(agent.last_active_at).getTime() > thresholdMs;
  });

  if (downAgents.length === 0) {
    return { triggered: false, message: '', severity: 'info' };
  }

  const names = downAgents.map((a) => a.name).join(', ');
  return {
    triggered: true,
    message: `${downAgents.length} agent(s) unresponsive for >${thresholdMinutes}m: ${names}`,
    severity: downAgents.length >= 3 ? 'critical' : 'warning',
  };
}

export function evaluateErrorRate(
  runs: Array<{ status: string }>,
  config: Record<string, unknown>,
): AlertEvalResult {
  const thresholdPercent = (config.threshold_percent as number) || 10;
  if (runs.length === 0) return { triggered: false, message: '', severity: 'info' };

  const failedCount = runs.filter((r) => r.status === 'failed' || r.status === 'timed_out').length;
  const errorRate = (failedCount / runs.length) * 100;

  if (errorRate < thresholdPercent) return { triggered: false, message: '', severity: 'info' };

  return {
    triggered: true,
    message: `Error rate is ${errorRate.toFixed(1)}% (${failedCount}/${runs.length} runs) — threshold: ${thresholdPercent}%`,
    severity: errorRate >= 50 ? 'critical' : 'warning',
  };
}

export function evaluateCostSpike(
  recentRuns: Array<{ cost_llm_usd: number; cost_external_usd: number }>,
  previousRuns: Array<{ cost_llm_usd: number; cost_external_usd: number }>,
  config: Record<string, unknown>,
): AlertEvalResult {
  const multiplier = (config.multiplier as number) || 2;

  const recentCost = recentRuns.reduce((s, r) => s + Number(r.cost_llm_usd) + Number(r.cost_external_usd), 0);
  const prevCost = previousRuns.reduce((s, r) => s + Number(r.cost_llm_usd) + Number(r.cost_external_usd), 0);
  const avgPrevDaily = previousRuns.length > 0 ? prevCost / 6 : 0; // 6 days of previous data

  if (avgPrevDaily === 0 || recentCost < avgPrevDaily * multiplier) {
    return { triggered: false, message: '', severity: 'info' };
  }

  return {
    triggered: true,
    message: `Daily cost $${recentCost.toFixed(2)} exceeds ${multiplier}x the 7-day avg ($${avgPrevDaily.toFixed(2)}/day)`,
    severity: recentCost >= avgPrevDaily * multiplier * 2 ? 'critical' : 'warning',
  };
}
