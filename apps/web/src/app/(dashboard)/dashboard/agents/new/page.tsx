'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';

export default function NewAgentPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '', model: '', framework: '', description: '', tags: '', integration_type: 'sdk',
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const agent = await api.agents.create({
        ...form,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()) : [],
      });
      toast('Agent registered successfully', 'success');
      router.push(`/dashboard/agents/${agent.id}`);
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }));

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Register New Agent</h1>
      <Card>
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Agent Name" value={form.name} onChange={update('name')} required placeholder="e.g. Invoice Processor v2" />
            <Input label="Model" value={form.model} onChange={update('model')} placeholder="e.g. gpt-4o, claude-sonnet-4-5" />
            <Input label="Framework" value={form.framework} onChange={update('framework')} placeholder="e.g. langchain, crewai, custom" />
            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">Integration Type</label>
              <select value={form.integration_type} onChange={update('integration_type')} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                <option value="sdk">SDK</option>
                <option value="api">REST API</option>
                <option value="native">Native Integration</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">Description</label>
              <textarea value={form.description} onChange={update('description')} rows={3} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="What does this agent do?" />
            </div>
            <Input label="Tags" value={form.tags} onChange={update('tags')} placeholder="comma-separated: finance, invoices, automation" description="Comma-separated list of tags" />
            <div className="flex gap-3 pt-2">
              <Button type="submit" loading={loading}>Register Agent</Button>
              <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
