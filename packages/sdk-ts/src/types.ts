export type { Agent as AgentData, Run, Action, AgentStatus, RunStatus, ActionType, PermissionAction } from '@warden/shared';

export interface WardenClientOptions {
  apiKey: string;
  baseUrl?: string;
}

export interface AgentOptions {
  id: string;
  apiKey: string;
  baseUrl?: string;
  owner?: string;
  permissions?: string[];
  spendLimit?: number;
  /** Offline behavior when Warden API is unreachable. Default: 'fail-open'. */
  offlineMode?: 'fail-open' | 'fail-closed';
  /** TTL for cached permission results in milliseconds. Default: 60000 (60s). */
  permissionCacheTtlMs?: number;
}

export interface RegisterAgentInput {
  name: string;
  slug?: string;
  model?: string;
  framework?: string;
  team_id?: string;
  owner_id?: string;
  integration_type?: 'sdk' | 'api' | 'native';
  description?: string;
  tags?: string[];
  spend_limit_monthly?: number;
}

export interface StartRunOptions {
  task?: string;
  metadata?: Record<string, unknown>;
}

export interface LogActionInput {
  type?: 'api_call' | 'db_read' | 'db_write' | 'file_read' | 'file_write' | 'message_send' | 'custom';
  /** Alias for description — matches spec `run.log({ action: '...' })`. */
  action?: string;
  description?: string;
  target?: string;
  /** Alias for cost_usd — matches spec `run.log({ cost: 0.04 })`. */
  cost?: number;
  cost_usd?: number;
  metadata?: Record<string, unknown>;
}

export interface RunResults {
  token_input?: number;
  token_output?: number;
  cost_llm_usd?: number;
  cost_external_usd?: number;
  output_summary?: string;
  metadata?: Record<string, unknown>;
}

export interface PermissionCheckResult {
  effect: 'allow' | 'deny' | 'require_approval';
  approval_id?: string;
  reason?: string;
}

export interface ActionResult {
  id: string;
  type: string;
  description: string | null;
  target: string | null;
  blocked: boolean;
  block_reason: string | null;
  timestamp: string;
}
