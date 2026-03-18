// ── Enums ──

export const AgentStatus = {
  ACTIVE: 'active',
  PAUSED: 'paused',
  DEPRECATED: 'deprecated',
  ERROR: 'error',
} as const;
export type AgentStatus = (typeof AgentStatus)[keyof typeof AgentStatus];

export const RunStatus = {
  RUNNING: 'running',
  SUCCESS: 'success',
  FAILED: 'failed',
  BLOCKED: 'blocked',
  TIMED_OUT: 'timed_out',
} as const;
export type RunStatus = (typeof RunStatus)[keyof typeof RunStatus];

export const ActionType = {
  API_CALL: 'api_call',
  DB_READ: 'db_read',
  DB_WRITE: 'db_write',
  FILE_READ: 'file_read',
  FILE_WRITE: 'file_write',
  MESSAGE_SEND: 'message_send',
  CUSTOM: 'custom',
} as const;
export type ActionType = (typeof ActionType)[keyof typeof ActionType];

export const PermissionEffect = {
  ALLOW: 'allow',
  DENY: 'deny',
} as const;
export type PermissionEffect = (typeof PermissionEffect)[keyof typeof PermissionEffect];

export const PermissionAction = {
  READ: 'read',
  WRITE: 'write',
  EXECUTE: 'execute',
  ANY: 'any',
} as const;
export type PermissionAction = (typeof PermissionAction)[keyof typeof PermissionAction];

export const IntegrationType = {
  SDK: 'sdk',
  API: 'api',
  NATIVE: 'native',
} as const;
export type IntegrationType = (typeof IntegrationType)[keyof typeof IntegrationType];

export const OrgPlan = {
  FREE: 'free',
  STARTER: 'starter',
  GROWTH: 'growth',
  ENTERPRISE: 'enterprise',
} as const;
export type OrgPlan = (typeof OrgPlan)[keyof typeof OrgPlan];

export const UserRole = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: 'member',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const ApprovalStatus = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  EXPIRED: 'expired',
} as const;
export type ApprovalStatus = (typeof ApprovalStatus)[keyof typeof ApprovalStatus];

export const AlertRuleType = {
  AGENT_DOWN: 'agent_down',
  ERROR_RATE: 'error_rate',
  COST_SPIKE: 'cost_spike',
} as const;
export type AlertRuleType = (typeof AlertRuleType)[keyof typeof AlertRuleType];

export const AlertSeverity = {
  INFO: 'info',
  WARNING: 'warning',
  CRITICAL: 'critical',
} as const;
export type AlertSeverity = (typeof AlertSeverity)[keyof typeof AlertSeverity];

// ── Core Entities ──

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: OrgPlan;
  agent_limit: number;
  api_key_hash: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  org_id: string | null;
  display_name: string | null;
  email?: string;
  role: UserRole;
  created_at: string;
}

export interface Team {
  id: string;
  org_id: string;
  name: string;
  created_at: string;
}

export interface Agent {
  id: string;
  org_id: string;
  name: string;
  slug: string;
  owner_id: string | null;
  team_id: string | null;
  model: string | null;
  framework: string | null;
  status: AgentStatus;
  integration_type: IntegrationType;
  permissions: unknown[];
  spend_limit_monthly: number | null;
  tags: string[];
  description: string | null;
  created_at: string;
  updated_at: string;
  last_active_at: string | null;
}

export interface Run {
  id: string;
  agent_id: string;
  org_id: string;
  task: string | null;
  status: RunStatus;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  token_input: number;
  token_output: number;
  cost_llm_usd: number;
  cost_external_usd: number;
  actions_count: number;
  error_message: string | null;
  policy_violations: unknown[];
  metadata: Record<string, unknown>;
}

export interface Action {
  id: string;
  run_id: string;
  agent_id: string;
  org_id: string;
  type: ActionType;
  description: string | null;
  target: string | null;
  cost_usd: number;
  blocked: boolean;
  block_reason: string | null;
  timestamp: string;
  metadata: Record<string, unknown>;
}

export interface Permission {
  id: string;
  agent_id: string;
  org_id: string;
  resource: string;
  action: PermissionAction;
  effect: PermissionEffect;
  requires_approval: boolean;
  approval_channel: string | null;
  created_by: string | null;
  created_at: string;
}

export interface ApprovalRequest {
  id: string;
  permission_id: string;
  run_id: string;
  agent_id: string;
  org_id: string;
  resource: string;
  action: string;
  status: ApprovalStatus;
  decided_by: string | null;
  decided_at: string | null;
  expires_at: string | null;
  context: Record<string, unknown>;
  created_at: string;
}

export interface Credential {
  id: string;
  org_id: string;
  name: string;
  service: string;
  agent_ids: string[];
  rotated_at: string | null;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  org_id: string;
  actor_type: 'user' | 'agent' | 'system';
  actor_id: string;
  event: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface AlertRule {
  id: string;
  org_id: string;
  name: string;
  type: AlertRuleType;
  config: Record<string, unknown>;
  agent_id: string | null;
  enabled: boolean;
  slack_webhook_url: string | null;
  created_at: string;
}

export interface AlertEvent {
  id: string;
  rule_id: string;
  org_id: string;
  agent_id: string | null;
  severity: AlertSeverity;
  message: string;
  details: Record<string, unknown>;
  acknowledged: boolean;
  acknowledged_by: string | null;
  created_at: string;
}

// ── API Request/Response Types ──

export interface CreateAgentRequest {
  name: string;
  model?: string;
  framework?: string;
  team_id?: string;
  owner_id?: string;
  integration_type?: IntegrationType;
  description?: string;
  tags?: string[];
  spend_limit_monthly?: number;
}

export interface UpdateAgentRequest {
  name?: string;
  model?: string;
  framework?: string;
  team_id?: string | null;
  owner_id?: string | null;
  status?: AgentStatus;
  description?: string;
  tags?: string[];
  spend_limit_monthly?: number | null;
}

export interface StartRunRequest {
  agent_id: string;
  task?: string;
  metadata?: Record<string, unknown>;
}

export interface CompleteRunRequest {
  token_input?: number;
  token_output?: number;
  cost_llm_usd?: number;
  cost_external_usd?: number;
  output_summary?: string;
  metadata?: Record<string, unknown>;
}

export interface FailRunRequest {
  error_message: string;
  token_input?: number;
  token_output?: number;
  cost_llm_usd?: number;
  metadata?: Record<string, unknown>;
}

export interface LogActionRequest {
  type: ActionType;
  description?: string;
  target?: string;
  cost_usd?: number;
  metadata?: Record<string, unknown>;
}

export interface CheckPermissionRequest {
  agent_id: string;
  resource: string;
  action: PermissionAction;
}

export interface CheckPermissionResponse {
  allowed: boolean;
  requires_approval: boolean;
  approval_id?: string;
  reason?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  has_more: boolean;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}

export interface DashboardOverview {
  total_agents: number;
  active_agents: number;
  runs_today: number;
  runs_this_week: number;
  active_runs: number;
  success_rate_7d: number;
  total_cost_mtd: number;
  error_rate_24h: number;
}

export interface AgentMetrics {
  runs_24h: number;
  runs_7d: number;
  runs_30d: number;
  success_rate: number;
  avg_duration_ms: number;
  total_cost_mtd: number;
  total_tokens: number;
}
