'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Download } from 'lucide-react';

export default function AuditPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [eventFilter, setEventFilter] = useState('');

  useEffect(() => {
    const params: Record<string, string> = { page: String(page), limit: '30' };
    if (eventFilter) params.event = eventFilter;
    api.audit.search(params).then(res => { setLogs(res.data || []); setTotal(res.total || 0); });
  }, [page, eventFilter]);

  async function handleExport() {
    const data = await api.audit.export({ format: 'csv' });
    const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data)], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'audit_log.csv'; a.click();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Audit Log</h1>
        <Button variant="secondary" onClick={handleExport}><Download className="h-4 w-4 mr-2" />Export CSV</Button>
      </div>
      <Input placeholder="Filter by event type..." value={eventFilter} onChange={e => setEventFilter(e.target.value)} className="max-w-xs" />
      <Card><CardBody className="p-0">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-gray-500 border-b"><th className="px-4 py-3">Timestamp</th><th className="px-4 py-3">Event</th><th className="px-4 py-3">Actor</th><th className="px-4 py-3">Resource</th></tr></thead>
          <tbody>
            {logs.map((log: any) => (
              <tr key={log.id} className="border-b border-gray-50">
                <td className="px-4 py-3 text-gray-500 text-xs">{new Date(log.created_at).toLocaleString()}</td>
                <td className="px-4 py-3"><Badge variant="info">{log.event}</Badge></td>
                <td className="px-4 py-3 text-xs">{log.actor_type}:{log.actor_id?.slice(0, 8)}</td>
                <td className="px-4 py-3 text-xs">{log.resource_type}{log.resource_id ? `:${log.resource_id.slice(0, 8)}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardBody></Card>
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">{total} entries</p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <Button variant="secondary" size="sm" disabled={logs.length < 30} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      </div>
    </div>
  );
}
