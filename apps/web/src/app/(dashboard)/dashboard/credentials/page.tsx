'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/ui/toast';
import { Plus, Key, Eye, RotateCw, Trash2 } from 'lucide-react';

export default function CredentialsPage() {
  const [credentials, setCredentials] = useState<any[]>([]);
  const [revealValue, setRevealValue] = useState('');
  const [showReveal, setShowReveal] = useState(false);
  const { toast } = useToast();

  useEffect(() => { load(); }, []);
  async function load() { const res = await api.credentials.list(); setCredentials(res.data || []); }

  async function reveal(id: string) {
    try {
      const res = await api.credentials.reveal(id);
      setRevealValue(res.value);
      setShowReveal(true);
    } catch (err) { toast((err as Error).message, 'error'); }
  }

  async function remove(id: string) { await api.credentials.delete(id); toast('Credential deleted', 'success'); load(); }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Credential Vault</h1>
        <Link href="/dashboard/credentials/new"><Button><Plus className="h-4 w-4 mr-2" />Store Credential</Button></Link>
      </div>
      {credentials.length === 0 ? (
        <EmptyState icon={<Key className="h-12 w-12" />} title="No credentials stored" description="Store API keys and tokens for your agents securely." />
      ) : (
        <Card><CardBody className="p-0">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-gray-500 border-b"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Service</th><th className="px-4 py-3">Last Rotated</th><th className="px-4 py-3">Actions</th></tr></thead>
            <tbody>
              {credentials.map((c: any) => (
                <tr key={c.id} className="border-b border-gray-50">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3 text-gray-500">{c.service}</td>
                  <td className="px-4 py-3 text-gray-500">{c.rotated_at ? new Date(c.rotated_at).toLocaleDateString() : 'Never'}</td>
                  <td className="px-4 py-3 flex gap-2">
                    <button onClick={() => reveal(c.id)} className="text-gray-400 hover:text-primary" title="Reveal"><Eye className="h-4 w-4" /></button>
                    <button onClick={() => remove(c.id)} className="text-gray-400 hover:text-danger" title="Delete"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody></Card>
      )}
      <Dialog open={showReveal} onClose={() => { setShowReveal(false); setRevealValue(''); }} title="Credential Value">
        <code className="block bg-gray-100 p-3 rounded-lg text-sm font-mono break-all">{revealValue}</code>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => { navigator.clipboard.writeText(revealValue); toast('Copied', 'success'); }}>Copy</Button>
      </Dialog>
    </div>
  );
}
