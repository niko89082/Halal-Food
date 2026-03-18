import {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';

export class WardenComplete implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Warden Complete',
    name: 'wardenComplete',
    icon: 'file:warden.svg',
    group: ['transform'],
    version: 1,
    description:
      'Mark this workflow run as complete in Warden. Place at the end of your workflow.',
    defaults: { name: 'Warden Complete' },
    inputs: ['main'],
    outputs: ['main'],
    credentials: [],
    properties: [
      {
        displayName: 'Output Summary',
        name: 'outputSummary',
        type: 'string',
        typeOptions: { rows: 2 },
        default: '',
        placeholder: 'Processed 14 invoices successfully',
        description:
          'Optional summary of what this run accomplished. Shown in run history.',
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const outputSummary = this.getNodeParameter('outputSummary', 0) as string;

    // Read Warden context injected by Warden Monitor
    const firstItem = items[0]?.json as Record<string, unknown>;
    const runId = firstItem?._warden_run_id as string;
    const apiUrl = firstItem?._warden_api_url as string;
    const apiKey = firstItem?._warden_api_key as string;

    // If no Warden context, pass through silently
    // This handles the case where Warden Monitor was unreachable
    if (!runId || !apiUrl || !apiKey) {
      return [items];
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    };

    // Mark run complete
    try {
      await fetch(`${apiUrl}/v1/runs/${runId}/complete`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          status: 'success',
          output_summary:
            outputSummary ||
            `Workflow completed with ${items.length} output item(s)`,
          metadata: {
            output_item_count: items.length,
            completed_at: new Date().toISOString(),
          },
        }),
      });
    } catch (_err) {
      // Non-fatal — the run will auto-timeout in Warden
      console.warn('[Warden] Could not complete run — API unreachable.');
    }

    // Strip Warden internal metadata from output
    // so it does not leak into downstream systems
    const cleanItems: INodeExecutionData[] = items.map((item) => {
      const json = { ...item.json };
      delete json._warden_run_id;
      delete json._warden_agent_id;
      delete json._warden_api_url;
      delete json._warden_api_key;
      return { ...item, json: json as IDataObject };
    });

    return [cleanItems];
  }
}
