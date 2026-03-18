'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardBody } from '@/components/ui/card';
import { AgentStatusBadge } from '@/components/agents/agent-status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Bot, Plus } from 'lucide-react';

export default function AgentsPage() {
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    setError(null);
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;

    api.agents.list(params)
      .then((res) => setAgents(res.data || []))
      .catch((err) => setError(err?.message || 'Failed to load agents'))
      .finally(() => setLoading(false));
  }, [search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Agents</h1>
        <Link href="/dashboard/agents/new">
          <Button><Plus className="h-4 w-4 mr-2" />Register Agent</Button>
        </Link>
      </div>

      <div className="flex gap-3">
        <Input placeholder="Search agents..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="error">Error</option>
          <option value="deprecated">Deprecated</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
          {error.includes('Invalid') || error.includes('expired') ? ' Try signing out and back in.' : ''}
        </div>
      )}

      {!loading && agents.length === 0 && !error ? (
        <EmptyState icon={<Bot className="h-12 w-12" />} title="No agents yet" description="Register your first agent to get started with Warden." actionLabel="Register Agent" onAction={() => window.location.href = '/dashboard/agents/new'} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map((agent) => (
            <Link key={agent.id} href={`/dashboard/agents/${agent.id}`}>
              <Card hover>
                <CardBody className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900">{agent.name}</h3>
                    <AgentStatusBadge status={agent.status} />
                  </div>
                  <div className="text-sm text-gray-500 space-y-1">
                    {agent.model && <p>Model: {agent.model}</p>}
                    {agent.framework && <p>Framework: {agent.framework}</p>}
                    <p>Type: {agent.integration_type}</p>
                  </div>
                  {agent.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {agent.tags.map((tag: string) => (
                        <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{tag}</span>
                      ))}
                    </div>
                  )}
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
