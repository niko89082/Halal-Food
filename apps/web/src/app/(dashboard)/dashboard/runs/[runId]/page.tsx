'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { RunStatusBadge } from '@/components/runs/run-status-badge';
import { Badge } from '@/components/ui/badge';

const typeIcons: Record<string, string> = { api_call: '🌐', db_read: '📖', db_write: '✏️', file_read: '📂', file_write: '💾', message_send: '✉️', custom: '⚙️' };

export default function RunDetailPage() {
  const { runId } = useParams<{ runId: string }>();
  const [run, setRun] = useState<any>(null);

  useEffect(() => { api.runs.get(runId).then(setRun); }, [runId]);

  if (!run) return <div className="animate-pulse"><div className="h-8 bg-gray-200 rounded w-1/3 mb-4" /><div className="h-64 bg-gray-200 rounded" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{run.task || 'Untitled Run'}</h1>
          <p className="text-sm text-gray-500">Agent: {run.agents?.name || run.agent_id}</p>
        </div>
        <RunStatusBadge status={run.status} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardBody><p className="text-xs text-gray-500">Duration</p><p className="text-lg font-bold">{run.duration_ms ? `${(run.duration_ms / 1000).toFixed(1)}s` : '—'}</p></CardBody></Card>
        <Card><CardBody><p className="text-xs text-gray-500">Actions</p><p className="text-lg font-bold">{run.actions_count}</p></CardBody></Card>
        <Card><CardBody><p className="text-xs text-gray-500">Tokens</p><p className="text-lg font-bold">{run.token_input + run.token_output}</p></CardBody></Card>
        <Card><CardBody><p className="text-xs text-gray-500">Cost</p><p className="text-lg font-bold">${(Number(run.cost_llm_usd) + Number(run.cost_external_usd)).toFixed(4)}</p></CardBody></Card>
      </div>

      {run.error_message && (
        <Card className="border-danger/30 bg-red-50"><CardBody><p className="text-sm text-danger font-medium">Error: {run.error_message}</p></CardBody></Card>
      )}

      <Card>
        <CardHeader><h2 className="font-semibold">Action Timeline</h2></CardHeader>
        <CardBody>
          {(!run.actions || run.actions.length === 0) ? (
            <p className="text-sm text-gray-400">No actions logged</p>
          ) : (
            <div className="relative pl-6 space-y-4">
              <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-gray-200" />
              {run.actions.map((action: any) => (
                <div key={action.id} className="relative">
                  <div className="absolute -left-4 w-3 h-3 rounded-full border-2 border-white bg-primary" style={{ top: '6px' }} />
                  <div className={`p-3 rounded-lg ${action.blocked ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span>{typeIcons[action.type] || '⚙️'}</span>
                      <span className="text-sm font-medium">{action.type}</span>
                      <span className="text-xs text-gray-400">{new Date(action.timestamp).toLocaleTimeString()}</span>
                      {action.blocked && <Badge variant="error">Blocked</Badge>}
                    </div>
                    {action.description && <p className="text-sm text-gray-600">{action.description}</p>}
                    {action.target && <p className="text-xs text-gray-400">Target: {action.target}</p>}
                    {action.cost_usd > 0 && <p className="text-xs text-gray-400">Cost: ${Number(action.cost_usd).toFixed(4)}</p>}
                    {action.block_reason && <p className="text-xs text-danger mt-1">{action.block_reason}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
