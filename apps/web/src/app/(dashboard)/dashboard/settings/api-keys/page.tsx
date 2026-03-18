'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { Key, RotateCw, Copy } from 'lucide-react';

export default function ApiKeysPage() {
  const [newKey, setNewKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  async function handleRotate() {
    if (!confirm('Are you sure? The existing API key will be invalidated immediately.')) return;
    setLoading(true);
    try {
      const res = await api.org.rotateApiKey();
      setNewKey(res.api_key);
      toast('API key rotated successfully', 'success');
    } catch (err) { toast((err as Error).message, 'error'); }
    finally { setLoading(false); }
  }

  function copyKey() {
    if (newKey) {
      navigator.clipboard.writeText(newKey);
      toast('API key copied to clipboard', 'success');
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">API Keys</h1>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Key className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Organization API Key</h2>
          </div>
        </CardHeader>
        <CardBody>
          <p className="text-sm text-gray-600 mb-4">
            Use this API key in your SDKs and integrations to authenticate with the Warden API.
            Rotating the key will invalidate the current one immediately.
          </p>

          {newKey ? (
            <div className="space-y-3">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm font-medium text-green-800 mb-2">
                  New API key generated — copy it now, it won&apos;t be shown again:
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-white border border-green-300 rounded px-3 py-2 text-sm font-mono break-all">
                    {newKey}
                  </code>
                  <Button variant="secondary" size="sm" onClick={copyKey}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-500 font-mono">warden_••••••••••••••••••••••••</p>
            </div>
          )}

          <div className="mt-4">
            <Button variant="secondary" onClick={handleRotate} loading={loading}>
              <RotateCw className="h-4 w-4 mr-2" />Rotate API Key
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold">SDK Quick Start</h2></CardHeader>
        <CardBody>
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">TypeScript</h3>
              <pre className="bg-gray-900 text-green-400 rounded-lg p-4 text-sm overflow-x-auto">
{`import { WardenClient } from '@warden/sdk';

const warden = new WardenClient({
  apiKey: 'YOUR_API_KEY',
  baseUrl: '${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001'}/v1',
});

const agent = await warden.registerAgent({
  name: 'my-agent',
  model: 'gpt-4',
});`}
              </pre>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Python</h3>
              <pre className="bg-gray-900 text-green-400 rounded-lg p-4 text-sm overflow-x-auto">
{`from warden_sdk import WardenClient

warden = WardenClient(
    api_key="YOUR_API_KEY",
    base_url="http://localhost:3001/v1",
)

agent = warden.register_agent(
    name="my-agent",
    model="gpt-4",
)`}
              </pre>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
