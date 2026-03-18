'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Card, CardBody } from '@/components/ui/card';
import { RunStatusBadge } from '@/components/runs/run-status-badge';
import { Button } from '@/components/ui/button';

export default function RunsPage() {
  const [runs, setRuns] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const params: Record<string, string> = { page: String(page), limit: '20' };
    if (statusFilter) params.status = statusFilter;
    api.runs.list(params).then(res => { setRuns(res.data || []); setTotal(res.total || 0); });
  }, [page, statusFilter]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Run History</h1>
      <div className="flex gap-3">
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
          <option value="">All</option><option value="running">Running</option><option value="success">Success</option><option value="failed">Failed</option>
        </select>
      </div>
      <Card><CardBody className="p-0">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-gray-500 border-b"><th className="px-4 py-3">Agent</th><th className="px-4 py-3">Task</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Started</th><th className="px-4 py-3">Duration</th><th className="px-4 py-3">Cost</th></tr></thead>
          <tbody>
            {runs.map((run: any) => (
              <tr key={run.id} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{run.agents?.name || '—'}</td>
                <td className="px-4 py-3"><Link href={`/dashboard/runs/${run.id}`} className="text-primary hover:underline">{run.task || 'Untitled'}</Link></td>
                <td className="px-4 py-3"><RunStatusBadge status={run.status} /></td>
                <td className="px-4 py-3 text-gray-500">{new Date(run.started_at).toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-500">{run.duration_ms ? `${(run.duration_ms / 1000).toFixed(1)}s` : '—'}</td>
                <td className="px-4 py-3 text-gray-500">${(Number(run.cost_llm_usd) + Number(run.cost_external_usd)).toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardBody></Card>
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{total} total runs</p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <Button variant="secondary" size="sm" disabled={runs.length < 20} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      </div>
    </div>
  );
}
