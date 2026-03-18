'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardBody } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { Bot, Code2, Check, Copy, CheckCheck } from 'lucide-react';

type Step = 1 | 2;

export default function OnboardingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [agentName, setAgentName] = useState('');
  const [agentModel, setAgentModel] = useState('gpt-4');
  const [apiKey, setApiKey] = useState('');
  const [agentId, setAgentId] = useState('');
  const [copied, setCopied] = useState(false);

  // Read API key from sessionStorage (set during signup)
  useEffect(() => {
    const key = sessionStorage.getItem('warden_api_key');
    if (key) {
      setApiKey(key);
      sessionStorage.removeItem('warden_api_key');
    }
  }, []);

  function handleCopyKey() {
    if (!apiKey) return;
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleRegisterAgent() {
    if (!agentName.trim()) return;
    setLoading(true);
    try {
      const agent = await api.agents.create({ name: agentName, model: agentModel });
      setAgentId(agent.id);
      setStep(2);
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally { setLoading(false); }
  }

  function handleFinish() {
    router.push('/dashboard');
  }

  const steps = [
    { num: 1 as Step, icon: Bot, label: 'Register Agent' },
    { num: 2 as Step, icon: Code2, label: 'Connect SDK' },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-2xl">
        <h1 className="text-3xl font-bold text-center mb-2">Welcome to Warden</h1>
        <p className="text-center text-gray-500 mb-8">Connect your first AI agent in 2 steps</p>

        {/* Step indicators */}
        <div className="flex items-center justify-center mb-8">
          {steps.map((s, i) => (
            <div key={s.num} className="flex items-center">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                step === s.num ? 'bg-primary text-white' :
                step > s.num ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
              }`}>
                {step > s.num ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
                {s.label}
              </div>
              {i < steps.length - 1 && (
                <div className={`w-12 h-0.5 mx-2 ${step > s.num ? 'bg-green-300' : 'bg-gray-200'}`} />
              )}
            </div>
          ))}
        </div>

        {/* API Key banner — shown on all steps if available */}
        {apiKey && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between mb-1">
              <p className="text-sm font-medium text-yellow-800">Your API Key</p>
              <button onClick={handleCopyKey} className="flex items-center gap-1 text-xs text-yellow-700 hover:text-yellow-900">
                {copied ? <CheckCheck className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <code className="text-xs font-mono break-all text-yellow-900">{apiKey}</code>
            <p className="text-xs text-yellow-600 mt-1">Save this now — it will not be shown again.</p>
          </div>
        )}

        <Card>
          <CardBody className="p-8">
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold">Register Your First Agent</h2>
                <p className="text-gray-600 text-sm">
                  Register an AI agent to start tracking its runs, actions, and costs.
                </p>
                <Input
                  label="Agent Name"
                  value={agentName}
                  onChange={e => setAgentName(e.target.value)}
                  placeholder="customer-support-agent"
                  required
                />
                <Input
                  label="Model"
                  value={agentModel}
                  onChange={e => setAgentModel(e.target.value)}
                  placeholder="gpt-4, claude-3, etc."
                />
                <Button onClick={handleRegisterAgent} loading={loading} className="w-full">
                  Register Agent
                </Button>
                <button onClick={handleFinish} className="w-full text-sm text-gray-400 hover:text-gray-600 mt-2">
                  Skip — I will do this later
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold">Connect Your SDK</h2>
                <p className="text-gray-600 text-sm">
                  Use the code snippet below to connect your agent to Warden.
                </p>

                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">TypeScript</h3>
                  <pre className="bg-gray-900 text-green-400 rounded-lg p-4 text-xs overflow-x-auto">
{`import { Agent } from '@warden/sdk';

const agent = new Agent({
  id: '${agentId || 'AGENT_ID'}',
  apiKey: '${apiKey || 'YOUR_API_KEY'}',
  baseUrl: 'http://localhost:3001/v1',
  owner: 'my-team',
});

await agent.run('Handle customer inquiry', async (run) => {
  // Your agent logic here
  run.log({ action: 'api_call', cost: 0.03 });
});`}
                  </pre>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Python</h3>
                  <pre className="bg-gray-900 text-green-400 rounded-lg p-4 text-xs overflow-x-auto">
{`from warden import Agent

agent = Agent(
    id="${agentId || 'AGENT_ID'}",
    api_key="${apiKey || 'YOUR_API_KEY'}",
    base_url="http://localhost:3001/v1",
    owner="my-team",
)

with agent.run(task="Handle customer inquiry") as run:
    run.log(action="api_call", cost=0.03)`}
                  </pre>
                </div>

                <Button onClick={handleFinish} className="w-full">
                  Go to Dashboard
                </Button>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
