'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { Plus, Trash2 } from 'lucide-react';

export default function PermissionsPage() {
  const { agentId } = useParams<{ agentId: string }>();
  const [permissions, setPermissions] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ resource: '', action: 'read', effect: 'allow', requires_approval: false });
  const { toast } = useToast();

  useEffect(() => { loadPermissions(); }, [agentId]);

  async function loadPermissions() {
    const res = await api.permissions.list(agentId);
    setPermissions(res.data || []);
  }

  async function addPermission(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.permissions.create(agentId, form);
      toast('Permission added', 'success');
      setShowAdd(false);
      loadPermissions();
    } catch (err) { toast((err as Error).message, 'error'); }
  }

  async function deletePermission(permId: string) {
    await api.permissions.delete(agentId, permId);
    toast('Permission removed', 'success');
    loadPermissions();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Permissions</h1>
        <Button onClick={() => setShowAdd(true)}><Plus className="h-4 w-4 mr-2" />Add Permission</Button>
      </div>

      <Card>
        <CardBody>
          {permissions.length === 0 ? (
            <p className="text-sm text-gray-400 py-4">No permissions configured. All actions are denied by default.</p>
          ) : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-gray-500 border-b"><th className="pb-2">Resource</th><th className="pb-2">Action</th><th className="pb-2">Effect</th><th className="pb-2">Approval</th><th className="pb-2"></th></tr></thead>
              <tbody>
                {permissions.map((p: any) => (
                  <tr key={p.id} className="border-b border-gray-50">
                    <td className="py-2 font-mono text-xs">{p.resource}</td>
                    <td className="py-2">{p.action}</td>
                    <td className="py-2"><Badge variant={p.effect === 'allow' ? 'success' : 'error'}>{p.effect}</Badge></td>
                    <td className="py-2">{p.requires_approval ? <Badge variant="warning">Required</Badge> : '—'}</td>
                    <td className="py-2"><button onClick={() => deletePermission(p.id)} className="text-gray-400 hover:text-danger"><Trash2 className="h-4 w-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      <Dialog open={showAdd} onClose={() => setShowAdd(false)} title="Add Permission">
        <form onSubmit={addPermission} className="space-y-4">
          <Input label="Resource Pattern" value={form.resource} onChange={e => setForm({ ...form, resource: e.target.value })} placeholder="e.g. salesforce.*, gmail.send" required />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">Action</label>
            <select value={form.action} onChange={e => setForm({ ...form, action: e.target.value })} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
              <option value="read">Read</option><option value="write">Write</option><option value="execute">Execute</option><option value="any">Any</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">Effect</label>
            <select value={form.effect} onChange={e => setForm({ ...form, effect: e.target.value })} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
              <option value="allow">Allow</option><option value="deny">Deny</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.requires_approval} onChange={e => setForm({ ...form, requires_approval: e.target.checked })} />Requires human approval</label>
          <Button type="submit">Add Permission</Button>
        </form>
      </Dialog>
    </div>
  );
}
