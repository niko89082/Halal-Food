import {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';

export class WardenMonitor implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Warden Monitor',
    name: 'wardenMonitor',
    icon: 'file:warden.svg',
    group: ['transform'],
    version: 1,
    description:
      'Start monitoring this workflow with Warden. Place at the beginning of your workflow.',
    defaults: { name: 'Warden Monitor' },
    inputs: ['main'],
    outputs: ['main'],
    credentials: [{ name: 'wardenApi', required: true }],
    properties: [
      {
        displayName: 'Agent ID',
        name: 'agentId',
        type: 'string',
        default: '',
        required: true,
        placeholder: 'my-invoice-processor',
        description:
          'A unique slug for this workflow. Use lowercase letters, numbers, and hyphens only. Example: email-responder-v2',
      },
      {
        displayName: 'Agent Name',
        name: 'agentName',
        type: 'string',
        default: '',
        placeholder: 'Invoice Processor',
        description: 'Human-readable name shown in the Warden dashboard.',
      },
      {
        displayName: 'Owner Team',
        name: 'ownerTeam',
        type: 'string',
        default: '',
        placeholder: 'finance-team',
        description:
          'Team responsible for this agent. Used for grouping in the dashboard.',
      },
      {
        displayName: 'Monthly Spend Limit (USD)',
        name: 'spendLimit',
        type: 'number',
        default: 0,
        description:
          'Optional monthly spend cap in USD. Set to 0 for unlimited.',
      },
      {
        displayName: 'Task Description',
        name: 'taskDescription',
        type: 'string',
        typeOptions: { rows: 2 },
        default: '',
        placeholder: 'Process incoming invoices and update accounting system',
        description: 'What this workflow run is doing. Appears in run history.',
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const credentials = await this.getCredentials('wardenApi');

    const apiUrl = (credentials.apiUrl as string).replace(/\/$/, '');
    const apiKey = credentials.apiKey as string;
    const agentId = this.getNodeParameter('agentId', 0) as string;
    const agentName = this.getNodeParameter('agentName', 0) as string;
    const ownerTeam = this.getNodeParameter('ownerTeam', 0) as string;
    const spendLimit = this.getNodeParameter('spendLimit', 0) as number;
    const taskDescription = this.getNodeParameter(
      'taskDescription',
      0,
    ) as string;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    };

    // 1. Register agent (upsert — safe to call on every run)
    try {
      await fetch(`${apiUrl}/v1/agents`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          slug: agentId,
          name: agentName || agentId,
          owner: ownerTeam || undefined,
          framework: 'n8n',
          integration_type: 'native',
          spend_limit_monthly: spendLimit > 0 ? spendLimit : null,
          tags: ['n8n'],
        }),
      });
    } catch (_err) {
      // Non-fatal — agent may already exist. Continue.
    }

    // 2. Start a run
    let runId: string;
    try {
      const runRes = await fetch(`${apiUrl}/v1/runs`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          agent_slug: agentId,
          task:
            taskDescription ||
            `n8n workflow run — ${new Date().toISOString()}`,
          metadata: {
            trigger: 'n8n',
            item_count: items.length,
            workflow_started_at: new Date().toISOString(),
          },
        }),
      });

      if (!runRes.ok) {
        const error = await runRes.text();
        throw new Error(`Failed to start Warden run: ${error}`);
      }

      const runData = (await runRes.json()) as Record<string, unknown>;
      runId = (runData.id || runData.run_id) as string;
    } catch (_err) {
      // If Warden API is unreachable, fail open — pass items through unchanged
      // so the workflow continues. Log a warning.
      console.warn(
        '[Warden] Could not start run — API unreachable. Continuing workflow.',
      );
      return [items];
    }

    // 3. Log the input as the first action
    try {
      await fetch(`${apiUrl}/v1/runs/${runId}/actions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          type: 'workflow_input',
          description: `Workflow started with ${items.length} input item(s)`,
          metadata: { item_count: items.length },
        }),
      });
    } catch (_) {
      // Non-fatal
    }

    // 4. Inject Warden context into every item
    // Downstream nodes and the Warden Complete node use this to log actions
    // and close the run correctly.
    const outputItems: INodeExecutionData[] = items.map((item) => ({
      ...item,
      json: {
        ...item.json,
        _warden_run_id: runId,
        _warden_agent_id: agentId,
        _warden_api_url: apiUrl,
        _warden_api_key: apiKey,
      },
    }));

    return [outputItems];
  }
}
