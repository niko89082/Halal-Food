'use client';

import { useState, useEffect } from 'react';
import { RunStatusBadge } from '@/components/runs/run-status-badge';
import { api } from '@/lib/api';

interface RunItem {
  id: string;
  agent_name: string;
  task: string;
  status: string;
  started_at: string;
}

export function LiveRunFeed() {
  const [runs, setRuns] = useState<RunItem[]>([]);

  useEffect(() => {
    async function fetchRuns() {
      try {
        const data = await api.runs.list({ limit: '10' });
        setRuns((data.data || []).map((r: any) => ({
          id: r.id,
          agent_name: r.agents?.name || 'Unknown',
          task: r.task || 'No task description',
          status: r.status,
          started_at: r.started_at,
        })));
      } catch {}
    }
    fetchRuns();
    const interval = setInterval(fetchRuns, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Live Run Feed</h3>
      {runs.length === 0 ? (
        <p className="text-sm text-gray-400 py-4">No recent runs</p>
      ) : (
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {runs.map((run) => (
            <div key={run.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{run.agent_name}</p>
                <p className="text-xs text-gray-500 truncate">{run.task}</p>
              </div>
              <RunStatusBadge status={run.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
