'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/ui/toast';
import { CheckCircle } from 'lucide-react';

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => { loadApprovals(); }, []);
  async function loadApprovals() { const res = await api.approvals.list(); setApprovals(res.data || []); }

  async function handleDecision(id: string, action: 'approve' | 'reject') {
    try {
      if (action === 'approve') await api.approvals.approve(id);
      else await api.approvals.reject(id);
      toast(`Request ${action}d`, 'success');
      loadApprovals();
    } catch (err) { toast((err as Error).message, 'error'); }
  }

  if (approvals.length === 0) return (
    <div><h1 className="text-2xl font-bold mb-6">Approvals</h1>
    <EmptyState icon={<CheckCircle className="h-12 w-12" />} title="No pending approvals" description="Approval requests from agents will appear here when permissions require human approval." /></div>
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Pending Approvals</h1>
      {approvals.map((a: any) => (
        <Card key={a.id}><CardBody>
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium">Agent: {a.agents?.name || a.agent_id}</p>
              <p className="text-sm text-gray-600 mt-1">Requesting <Badge variant="info">{a.action}</Badge> access to <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">{a.resource}</code></p>
              {a.expires_at && <p className="text-xs text-gray-400 mt-2">Expires: {new Date(a.expires_at).toLocaleString()}</p>}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => handleDecision(a.id, 'approve')}>Approve</Button>
              <Button variant="danger" size="sm" onClick={() => handleDecision(a.id, 'reject')}>Reject</Button>
            </div>
          </div>
        </CardBody></Card>
      ))}
    </div>
  );
}
