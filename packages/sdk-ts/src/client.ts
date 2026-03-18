import type { AgentData } from './types.js';
import { WardenRun } from './run.js';
import { WardenApiError, WardenNetworkError, WardenAuthError } from './errors.js';
import type { WardenClientOptions, RegisterAgentInput, StartRunOptions, PermissionCheckResult } from './types.js';

export class WardenClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(options: WardenClientOptions) {
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl || 'https://api.warden.dev').replace(/\/$/, '');
  }

  async registerAgent(input: RegisterAgentInput): Promise<AgentData> {
    return this._request<AgentData>('POST', '/v1/agents', input);
  }

  async getAgent(agentId: string): Promise<AgentData> {
    return this._request<AgentData>('GET', `/v1/agents/${agentId}`);
  }

  async updateAgentStatus(agentId: string, status: string): Promise<void> {
    await this._request('PATCH', `/v1/agents/${agentId}`, { status });
  }

  async startRun(agentId: string, options?: StartRunOptions): Promise<WardenRun> {
    const run = await this._request<{ id: string }>('POST', '/v1/runs', {
      agent_id: agentId,
      task: options?.task,
      metadata: options?.metadata,
    });
    return new WardenRun(run.id, agentId, this);
  }

  async checkPermission(agentId: string, resource: string, action: string): Promise<PermissionCheckResult> {
    return this._request<PermissionCheckResult>('POST', '/v1/check', {
      agent_id: agentId,
      resource,
      action,
    });
  }

  /** @internal */
  async _request<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
    };

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });

      if (response.status === 401) {
        throw new WardenAuthError('Invalid API key');
      }

      const data = await response.json() as Record<string, unknown>;

      if (!response.ok) {
        const err = data.error as { code: string; message: string } | undefined;
        throw new WardenApiError(
          err?.message || `Request failed with status ${response.status}`,
          response.status,
          err?.code || 'UNKNOWN',
        );
      }

      return data as T;
    } catch (error) {
      if (error instanceof WardenApiError || error instanceof WardenAuthError) throw error;
      throw new WardenNetworkError(
        `Failed to reach Warden API: ${(error as Error).message}`,
        error as Error,
      );
    }
  }
}
