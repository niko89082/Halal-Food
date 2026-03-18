'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardBody } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';

export default function NewAlertRulePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'error_rate', threshold: '10', window: '60', slack_webhook_url: '' });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const config: Record<string, number> = {};
      if (form.type === 'error_rate') { config.threshold_percent = Number(form.threshold); config.window_minutes = Number(form.window); }
      if (form.type === 'agent_down') { config.threshold_minutes = Number(form.threshold); }
      if (form.type === 'cost_spike') { config.multiplier = Number(form.threshold); }
      await api.alerts.createRule({ name: form.name, type: form.type, config, slack_webhook_url: form.slack_webhook_url || null });
      toast('Alert rule created', 'success');
      router.push('/dashboard/alerts/rules');
    } catch (err) { toast((err as Error).message, 'error'); }
    finally { setLoading(false); }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Create Alert Rule</h1>
      <Card><CardBody>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Rule Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">Alert Type</label>
            <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
              <option value="error_rate">Error Rate Spike</option><option value="agent_down">Agent Down</option><option value="cost_spike">Cost Spike</option>
            </select>
          </div>
          <Input label={form.type === 'error_rate' ? 'Threshold %' : form.type === 'cost_spike' ? 'Multiplier' : 'Minutes'} type="number" value={form.threshold} onChange={e => setForm({ ...form, threshold: e.target.value })} />
          {form.type === 'error_rate' && <Input label="Window (minutes)" type="number" value={form.window} onChange={e => setForm({ ...form, window: e.target.value })} />}
          <Input label="Slack Webhook URL" value={form.slack_webhook_url} onChange={e => setForm({ ...form, slack_webhook_url: e.target.value })} placeholder="https://hooks.slack.com/services/..." />
          <div className="flex gap-3"><Button type="submit" loading={loading}>Create Rule</Button><Button variant="secondary" onClick={() => router.back()}>Cancel</Button></div>
        </form>
      </CardBody></Card>
    </div>
  );
}
