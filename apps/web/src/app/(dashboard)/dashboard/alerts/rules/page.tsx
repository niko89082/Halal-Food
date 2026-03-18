'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { Plus, Trash2 } from 'lucide-react';

export default function AlertRulesPage() {
  const [rules, setRules] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => { loadRules(); }, []);

  async function loadRules() {
    const res = await api.alerts.listRules();
    setRules(res.data || []);
  }

  async function toggleRule(id: string, enabled: boolean) {
    await api.alerts.updateRule(id, { enabled: !enabled });
    toast(enabled ? 'Rule disabled' : 'Rule enabled', 'success');
    loadRules();
  }

  async function deleteRule(id: string) {
    await api.alerts.deleteRule(id);
    toast('Rule deleted', 'success');
    loadRules();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Alert Rules</h1>
        <Link href="/dashboard/alerts/rules/new"><Button><Plus className="h-4 w-4 mr-2" />New Rule</Button></Link>
      </div>
      {rules.map((rule: any) => (
        <Card key={rule.id}><CardBody className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2"><span className="font-medium">{rule.name}</span><Badge variant="info">{rule.type}</Badge>{!rule.enabled && <Badge variant="neutral">Disabled</Badge>}</div>
            <p className="text-xs text-gray-500 mt-1">{JSON.stringify(rule.config)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => toggleRule(rule.id, rule.enabled)}>{rule.enabled ? 'Disable' : 'Enable'}</Button>
            <button onClick={() => deleteRule(rule.id)} className="text-gray-400 hover:text-danger"><Trash2 className="h-4 w-4" /></button>
          </div>
        </CardBody></Card>
      ))}
    </div>
  );
}
