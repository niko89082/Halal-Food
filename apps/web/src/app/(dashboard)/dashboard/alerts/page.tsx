'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Card, CardBody } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { Bell, Settings } from 'lucide-react';

const severityVariant: Record<string, 'error' | 'warning' | 'info'> = { critical: 'error', warning: 'warning', info: 'info' };

export default function AlertsPage() {
  const [events, setEvents] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => { loadEvents(); }, []);

  async function loadEvents() {
    const res = await api.alerts.listEvents({ limit: '50' });
    setEvents(res.data || []);
  }

  async function acknowledge(id: string) {
    await api.alerts.acknowledgeEvent(id);
    toast('Alert acknowledged', 'success');
    loadEvents();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Alerts</h1>
        <Link href="/dashboard/alerts/rules"><Button variant="secondary"><Settings className="h-4 w-4 mr-2" />Alert Rules</Button></Link>
      </div>
      <div className="space-y-3">
        {events.length === 0 ? <p className="text-gray-400 text-sm py-8 text-center">No alerts</p> :
          events.map((event: any) => (
            <Card key={event.id}><CardBody className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="h-4 w-4 text-gray-400" />
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant={severityVariant[event.severity] || 'info'}>{event.severity}</Badge>
                    <span className="text-sm font-medium">{event.message}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{new Date(event.created_at).toLocaleString()} · {event.alert_rules?.name || ''}</p>
                </div>
              </div>
              {!event.acknowledged && <Button variant="ghost" size="sm" onClick={() => acknowledge(event.id)}>Acknowledge</Button>}
            </CardBody></Card>
          ))}
      </div>
    </div>
  );
}
