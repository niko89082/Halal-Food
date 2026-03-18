'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardBody } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';

export default function EditAgentPage() {
  const { agentId } = useParams<{ agentId: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', model: '', framework: '', description: '', tags: '' });

  useEffect(() => {
    api.agents.get(agentId).then((a: any) => setForm({
      name: a.name || '', model: a.model || '', framework: a.framework || '',
      description: a.description || '', tags: (a.tags || []).join(', '),
    }));
  }, [agentId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.agents.update(agentId, { ...form, tags: form.tags ? form.tags.split(',').map(t => t.trim()) : [] });
      toast('Agent updated', 'success');
      router.push(`/dashboard/agents/${agentId}`);
    } catch (err) { toast((err as Error).message, 'error'); }
    finally { setLoading(false); }
  }

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }));

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Edit Agent</h1>
      <Card><CardBody>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Name" value={form.name} onChange={update('name')} required />
          <Input label="Model" value={form.model} onChange={update('model')} />
          <Input label="Framework" value={form.framework} onChange={update('framework')} />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea value={form.description} onChange={update('description')} rows={3} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </div>
          <Input label="Tags" value={form.tags} onChange={update('tags')} description="Comma-separated" />
          <div className="flex gap-3"><Button type="submit" loading={loading}>Save</Button><Button variant="secondary" onClick={() => router.back()}>Cancel</Button></div>
        </form>
      </CardBody></Card>
    </div>
  );
}
