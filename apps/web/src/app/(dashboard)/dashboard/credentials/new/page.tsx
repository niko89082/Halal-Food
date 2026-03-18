'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardBody } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';

export default function NewCredentialPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', service: '', value: '' });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.credentials.create(form);
      toast('Credential stored securely', 'success');
      router.push('/dashboard/credentials');
    } catch (err) { toast((err as Error).message, 'error'); }
    finally { setLoading(false); }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Store Credential</h1>
      <Card><CardBody>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="e.g. OpenAI API Key" />
          <Input label="Service" value={form.service} onChange={e => setForm({ ...form, service: e.target.value })} required placeholder="e.g. openai, stripe, salesforce" />
          <Input label="Secret Value" type="password" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} required placeholder="sk-..." />
          <div className="flex gap-3"><Button type="submit" loading={loading}>Store Credential</Button><Button variant="secondary" onClick={() => router.back()}>Cancel</Button></div>
        </form>
      </CardBody></Card>
    </div>
  );
}
