export const createAgentSchema = {
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      model: { type: 'string', maxLength: 255 },
      framework: { type: 'string', maxLength: 255 },
      team_id: { type: 'string', format: 'uuid' },
      owner_id: { type: 'string', format: 'uuid' },
      integration_type: { type: 'string', enum: ['sdk', 'api', 'native'] },
      description: { type: 'string', maxLength: 2000 },
      tags: { type: 'array', items: { type: 'string', maxLength: 100 }, maxItems: 20 },
      spend_limit_monthly: { type: 'number', minimum: 0 },
    },
    additionalProperties: false,
  },
} as const;

export const updateAgentSchema = {
  body: {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      model: { type: 'string', maxLength: 255 },
      framework: { type: 'string', maxLength: 255 },
      team_id: { type: ['string', 'null'] },
      owner_id: { type: ['string', 'null'] },
      status: { type: 'string', enum: ['active', 'paused', 'deprecated', 'error'] },
      description: { type: 'string', maxLength: 2000 },
      tags: { type: 'array', items: { type: 'string', maxLength: 100 }, maxItems: 20 },
      spend_limit_monthly: { type: ['number', 'null'], minimum: 0 },
    },
    additionalProperties: false,
  },
} as const;

export const listAgentsQuerySchema = {
  querystring: {
    type: 'object',
    properties: {
      status: { type: 'string', enum: ['active', 'paused', 'deprecated', 'error'] },
      team_id: { type: 'string', format: 'uuid' },
      tags: { type: 'string' },
      search: { type: 'string', maxLength: 255 },
      page: { type: 'integer', minimum: 1, default: 1 },
      limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
    },
    additionalProperties: false,
  },
} as const;

export const startRunSchema = {
  body: {
    type: 'object',
    required: ['agent_id'],
    properties: {
      agent_id: { type: 'string', format: 'uuid' },
      task: { type: 'string', maxLength: 5000 },
      metadata: { type: 'object' },
    },
    additionalProperties: false,
  },
} as const;

export const completeRunSchema = {
  body: {
    type: 'object',
    properties: {
      token_input: { type: 'integer', minimum: 0 },
      token_output: { type: 'integer', minimum: 0 },
      cost_llm_usd: { type: 'number', minimum: 0 },
      cost_external_usd: { type: 'number', minimum: 0 },
      output_summary: { type: 'string', maxLength: 10000 },
      metadata: { type: 'object' },
    },
    additionalProperties: false,
  },
} as const;

export const failRunSchema = {
  body: {
    type: 'object',
    required: ['error_message'],
    properties: {
      error_message: { type: 'string', maxLength: 5000 },
      token_input: { type: 'integer', minimum: 0 },
      token_output: { type: 'integer', minimum: 0 },
      cost_llm_usd: { type: 'number', minimum: 0 },
      metadata: { type: 'object' },
    },
    additionalProperties: false,
  },
} as const;

export const logActionSchema = {
  body: {
    type: 'object',
    required: ['type'],
    properties: {
      type: {
        type: 'string',
        enum: ['api_call', 'db_read', 'db_write', 'file_read', 'file_write', 'message_send', 'custom'],
      },
      description: { type: 'string', maxLength: 2000 },
      target: { type: 'string', maxLength: 1000 },
      cost_usd: { type: 'number', minimum: 0 },
      metadata: { type: 'object' },
    },
    additionalProperties: false,
  },
} as const;

export const createTeamSchema = {
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
    },
    additionalProperties: false,
  },
} as const;

export const createAlertRuleSchema = {
  body: {
    type: 'object',
    required: ['name', 'type', 'config'],
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      type: { type: 'string', enum: ['agent_down', 'error_rate', 'cost_spike'] },
      config: { type: 'object' },
      agent_id: { type: ['string', 'null'], format: 'uuid' },
      enabled: { type: 'boolean', default: true },
      slack_webhook_url: { type: ['string', 'null'], maxLength: 1000 },
    },
    additionalProperties: false,
  },
} as const;

export const createPermissionSchema = {
  body: {
    type: 'object',
    required: ['resource', 'action', 'effect'],
    properties: {
      resource: { type: 'string', minLength: 1, maxLength: 500 },
      action: { type: 'string', enum: ['read', 'write', 'execute', 'any'] },
      effect: { type: 'string', enum: ['allow', 'deny'] },
      requires_approval: { type: 'boolean', default: false },
      approval_channel: { type: ['string', 'null'], maxLength: 500 },
    },
    additionalProperties: false,
  },
} as const;

export const checkPermissionSchema = {
  body: {
    type: 'object',
    required: ['agent_id', 'resource', 'action'],
    properties: {
      agent_id: { type: 'string', format: 'uuid' },
      resource: { type: 'string', minLength: 1, maxLength: 500 },
      action: { type: 'string', enum: ['read', 'write', 'execute', 'any'] },
    },
    additionalProperties: false,
  },
} as const;

export const createCredentialSchema = {
  body: {
    type: 'object',
    required: ['name', 'service', 'value'],
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      service: { type: 'string', minLength: 1, maxLength: 255 },
      value: { type: 'string', minLength: 1 },
      agent_ids: { type: 'array', items: { type: 'string', format: 'uuid' } },
      expires_at: { type: ['string', 'null'] },
    },
    additionalProperties: false,
  },
} as const;
