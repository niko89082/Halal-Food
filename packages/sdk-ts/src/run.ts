import type { WardenClient } from './client.js';
import type { LogActionInput, RunResults, ActionResult } from './types.js';

export class WardenRun {
  readonly id: string;
  readonly agentId: string;
  private client: WardenClient;
  private completed = false;

  constructor(id: string, agentId: string, client: WardenClient) {
    this.id = id;
    this.agentId = agentId;
    this.client = client;
  }

  /** Log an action. Accepts spec shorthand: `run.log({ action: '...', cost: 0.04 })`. */
  async log(input: LogActionInput): Promise<ActionResult> {
    return this.logAction(input);
  }

  async logAction(input: LogActionInput): Promise<ActionResult> {
    this.ensureActive();
    return this.client._request<ActionResult>('POST', `/v1/runs/${this.id}/actions`, {
      type: input.type || 'custom',
      description: input.action || input.description,
      target: input.target,
      cost_usd: input.cost ?? input.cost_usd,
      metadata: input.metadata,
    });
  }

  async complete(results?: RunResults): Promise<void> {
    this.ensureActive();
    await this.client._request('POST', `/v1/runs/${this.id}/complete`, results || {});
    this.completed = true;
  }

  async fail(error: string | Error, results?: RunResults): Promise<void> {
    this.ensureActive();
    const errorMessage = error instanceof Error ? error.message : error;
    await this.client._request('POST', `/v1/runs/${this.id}/fail`, {
      error_message: errorMessage,
      ...results,
    });
    this.completed = true;
  }

  get isCompleted(): boolean {
    return this.completed;
  }

  private ensureActive(): void {
    if (this.completed) {
      throw new Error('Run has already been completed or failed');
    }
  }
}
