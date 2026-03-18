'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';

export default function SettingsPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [org, setOrg] = useState<any>(null);

  useEffect(() => {
    api.org.get().then(setOrg).catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.org.update({ name: org.name, billing_email: org.billing_email });
      toast('Settings saved', 'success');
    } catch (err) { toast((err as Error).message, 'error'); }
    finally { setLoading(false); }
  }

  if (!org) return <div className="animate-pulse h-64 bg-gray-100 rounded-xl" />;

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Organization Settings</h1>

      <Card>
        <CardHeader><h2 className="font-semibold">General</h2></CardHeader>
        <CardBody>
          <form onSubmit={handleSave} className="space-y-4">
            <Input
              label="Organization Name"
              value={org.name || ''}
              onChange={e => setOrg({ ...org, name: e.target.value })}
              required
            />
            <Input
              label="Billing Email"
              type="email"
              value={org.billing_email || ''}
              onChange={e => setOrg({ ...org, billing_email: e.target.value })}
              placeholder="billing@company.com"
            />
            <Input
              label="Plan"
              value={org.plan || 'free'}
              disabled
            />
            <Button type="submit" loading={loading}>Save Changes</Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold text-danger">Danger Zone</h2></CardHeader>
        <CardBody>
          <p className="text-sm text-gray-600 mb-3">
            Deleting the organization will permanently remove all agents, runs, credentials, and data.
          </p>
          <Button variant="danger" disabled>Delete Organization</Button>
        </CardBody>
      </Card>
    </div>
  );
}
