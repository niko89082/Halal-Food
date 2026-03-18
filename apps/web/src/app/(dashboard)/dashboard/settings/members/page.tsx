'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/ui/toast';
import { Users, UserPlus } from 'lucide-react';

export default function MembersPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => { loadMembers(); }, []);

  async function loadMembers() {
    try {
      const res = await api.org.members();
      setMembers(res.data || res || []);
    } catch { setMembers([]); }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.auth.invite({ email: inviteEmail, role: inviteRole });
      toast('Invitation sent', 'success');
      setShowInvite(false);
      setInviteEmail('');
      loadMembers();
    } catch (err) { toast((err as Error).message, 'error'); }
    finally { setLoading(false); }
  }

  const roleBadgeVariant = (role: string) => {
    switch (role) {
      case 'owner': return 'error' as const;
      case 'admin': return 'warning' as const;
      default: return 'info' as const;
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Team Members</h1>
        <Button onClick={() => setShowInvite(true)}>
          <UserPlus className="h-4 w-4 mr-2" />Invite Member
        </Button>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={<Users className="h-12 w-12" />}
          title="No team members"
          description="Invite team members to collaborate on your AI agent workforce."
        />
      ) : (
        <Card>
          <CardBody className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m: any) => (
                  <tr key={m.id} className="border-b border-gray-50">
                    <td className="px-4 py-3">{m.email}</td>
                    <td className="px-4 py-3">{m.full_name || '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant={roleBadgeVariant(m.role)}>{m.role}</Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {m.created_at ? new Date(m.created_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}

      <Dialog open={showInvite} onClose={() => setShowInvite(false)} title="Invite Member">
        <form onSubmit={handleInvite} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            value={inviteEmail}
            onChange={e => setInviteEmail(e.target.value)}
            required
            placeholder="colleague@company.com"
          />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">Role</label>
            <select
              value={inviteRole}
              onChange={e => setInviteRole(e.target.value)}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex gap-3">
            <Button type="submit" loading={loading}>Send Invite</Button>
            <Button variant="secondary" onClick={() => setShowInvite(false)}>Cancel</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
