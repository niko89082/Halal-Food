'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { AgentStatusBadge } from '@/components/agents/agent-status-badge';
import { RunStatusBadge } from '@/components/runs/run-status-badge';
import { useToast } from '@/components/ui/toast';
import { Pencil, Shield } from 'lucide-react';

export default function AgentDetailPage() {
  const { agentId } = useParams<{ agentId: string }>();
  const [agent, setAgent] = useState<any>(null);
  const [runs, setRuns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    Promise.all([
      api.agents.get(agentId),
      api.runs.list({ agent_id: agentId, limit: '10' }),
    ]).then(([a, r]) => { setAgent(a); setRuns(r.data || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [agentId]);

  async function toggleStatus() {
    if (!agent) return;
    const newStatus = agent.status === 'active' ? 'paused' : 'active';
    try {
      await api.agents.update(agentId, { status: newStatus });
      setAgent({ ...agent, status: newStatus });
      toast(`Agent ${newStatus}`, 'success');
    } catch (err) { toast((err as Error).message, 'error'); }
  }

  if (loading) return <div className="animate-pulse space-y-4"><div className="h-8 bg-gray-200 rounded w-1/3" /><div className="h-32 bg-gray-200 rounded" /></div>;
  if (!agent) return <p>Agent not found</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{agent.name}</h1>
          <p className="text-sm text-gray-500">{agent.slug} · {agent.integration_type}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/dashboard/agents/${agentId}/permissions`}><Button variant="secondary" size="sm"><Shield className="h-4 w-4 mr-1" />Permissions</Button></Link>
          <Link href={`/dashboard/agents/${agentId}/edit`}><Button variant="secondary" size="sm"><Pencil className="h-4 w-4 mr-1" />Edit</Button></Link>
          <Button variant={agent.status === 'active' ? 'secondary' : 'primary'} size="sm" onClick={toggleStatus}>
            {agent.status === 'active' ? 'Pause' : 'Activate'}
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <AgentStatusBadge status={agent.status} />
        {agent.model && <span className="text-sm text-gray-500">Model: {agent.model}</span>}
        {agent.framework && <span className="text-sm text-gray-500">Framework: {agent.framework}</span>}
      </div>

      {agent.metrics && (
        <div className="grid grid-cols-3 gap-4">
          <Card><CardBody><p className="text-sm text-gray-500">Total Runs</p><p className="text-2xl font-bold">{agent.metrics.total_runs}</p></CardBody></Card>
          <Card><CardBody><p className="text-sm text-gray-500">Success Rate</p><p className="text-2xl font-bold">{agent.metrics.success_rate}%</p></CardBody></Card>
          <Card><CardBody><p className="text-sm text-gray-500">Total Cost</p><p className="text-2xl font-bold">${Number(agent.metrics.total_cost).toFixed(2)}</p></CardBody></Card>
        </div>
      )}

      <Card>
        <CardHeader><h2 className="font-semibold">Recent Runs</h2></CardHeader>
        <CardBody>
          {runs.length === 0 ? <p className="text-sm text-gray-400">No runs yet</p> : (
            <div className="divide-y divide-gray-100">
              {runs.map((run: any) => (
                <Link key={run.id} href={`/dashboard/runs/${run.id}`} className="flex items-center justify-between py-3 hover:bg-gray-50 px-2 rounded">
                  <div>
                    <p className="text-sm font-medium">{run.task || 'Untitled run'}</p>
                    <p className="text-xs text-gray-500">{new Date(run.started_at).toLocaleString()}</p>
                  </div>
                  <RunStatusBadge status={run.status} />
                </Link>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
