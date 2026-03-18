'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';

interface Integration {
  id: string;
  name: string;
  description: string;
  connected: boolean;
  configField: string;
  configPlaceholder: string;
}

const INTEGRATIONS: Integration[] = [
  {
    id: 'slack',
    name: 'Slack',
    description: 'Receive real-time alert notifications and approval requests in Slack channels.',
    connected: false,
    configField: 'Webhook URL',
    configPlaceholder: 'https://hooks.slack.com/services/...',
  },
  {
    id: 'pagerduty',
    name: 'PagerDuty',
    description: 'Route critical agent alerts to PagerDuty for on-call incident management.',
    connected: false,
    configField: 'Integration Key',
    configPlaceholder: 'Enter PagerDuty integration key',
  },
  {
    id: 'webhook',
    name: 'Custom Webhook',
    description: 'Send event payloads to any HTTP endpoint for custom integrations.',
    connected: false,
    configField: 'Endpoint URL',
    configPlaceholder: 'https://your-server.com/webhooks/warden',
  },
];

export default function IntegrationsPage() {
  const { toast } = useToast();
  const [configs, setConfigs] = useState<Record<string, string>>({});
  const [connected, setConnected] = useState<Record<string, boolean>>({});

  function handleConnect(integration: Integration) {
    const value = configs[integration.id];
    if (!value) {
      toast(`Please enter a ${integration.configField}`, 'error');
      return;
    }
    setConnected(prev => ({ ...prev, [integration.id]: true }));
    toast(`${integration.name} connected`, 'success');
  }

  function handleDisconnect(integration: Integration) {
    setConnected(prev => ({ ...prev, [integration.id]: false }));
    setConfigs(prev => ({ ...prev, [integration.id]: '' }));
    toast(`${integration.name} disconnected`, 'success');
  }

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Integrations</h1>
      <p className="text-gray-600">
        Connect external services to receive alerts, manage approvals, and extend Warden&apos;s capabilities.
      </p>

      {INTEGRATIONS.map(integration => {
        const isConnected = connected[integration.id] || integration.connected;
        return (
          <Card key={integration.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="font-semibold">{integration.name}</h2>
                  <Badge variant={isConnected ? 'success' : 'neutral'}>
                    {isConnected ? 'Connected' : 'Not connected'}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <p className="text-sm text-gray-600 mb-4">{integration.description}</p>
              {isConnected ? (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-500">
                    {integration.configField}: ••••••••••••
                  </span>
                  <Button variant="danger" size="sm" onClick={() => handleDisconnect(integration)}>
                    Disconnect
                  </Button>
                </div>
              ) : (
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <Input
                      label={integration.configField}
                      value={configs[integration.id] || ''}
                      onChange={e => setConfigs(prev => ({ ...prev, [integration.id]: e.target.value }))}
                      placeholder={integration.configPlaceholder}
                    />
                  </div>
                  <Button size="sm" onClick={() => handleConnect(integration)}>Connect</Button>
                </div>
              )}
            </CardBody>
          </Card>
        );
      })}
    </div>
  );
}
