import { createBrowserClient } from './supabase/client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const supabase = createBrowserClient();
  const { data: { session } } = await supabase.auth.getSession();
  return {
    'Content-Type': 'application/json',
    ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
  };
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers = await getAuthHeaders();
  // Only send Content-Type: application/json when there is a body,
  // otherwise Fastify rejects the empty payload.
  if (!body) delete headers['Content-Type'];
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Request failed');
  return data as T;
}

export const api = {
  agents: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<any>('GET', `/v1/agents${qs}`);
    },
    create: (data: any) => request<any>('POST', '/v1/agents', data),
    get: (id: string) => request<any>('GET', `/v1/agents/${id}`),
    update: (id: string, data: any) => request<any>('PATCH', `/v1/agents/${id}`, data),
    delete: (id: string) => request<any>('DELETE', `/v1/agents/${id}`),
    getMetrics: (id: string) => request<any>('GET', `/v1/agents/${id}/metrics`),
  },
  runs: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<any>('GET', `/v1/runs${qs}`);
    },
    get: (id: string) => request<any>('GET', `/v1/runs/${id}`),
  },
  dashboard: {
    overview: () => request<any>('GET', '/v1/dashboard/overview'),
    costBreakdown: () => request<any>('GET', '/v1/dashboard/cost-breakdown'),
  },
  alerts: {
    listRules: () => request<any>('GET', '/v1/alerts/rules'),
    createRule: (data: any) => request<any>('POST', '/v1/alerts/rules', data),
    updateRule: (id: string, data: any) => request<any>('PATCH', `/v1/alerts/rules/${id}`, data),
    deleteRule: (id: string) => request<any>('DELETE', `/v1/alerts/rules/${id}`),
    listEvents: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<any>('GET', `/v1/alerts/events${qs}`);
    },
    acknowledgeEvent: (id: string) => request<any>('POST', `/v1/alerts/events/${id}/acknowledge`),
  },
  permissions: {
    list: (agentId: string) => request<any>('GET', `/v1/agents/${agentId}/permissions`),
    create: (agentId: string, data: any) => request<any>('POST', `/v1/agents/${agentId}/permissions`, data),
    delete: (agentId: string, permId: string) => request<any>('DELETE', `/v1/agents/${agentId}/permissions/${permId}`),
    check: (data: any) => request<any>('POST', '/v1/check', data),
  },
  approvals: {
    list: () => request<any>('GET', '/v1/approvals'),
    approve: (id: string) => request<any>('POST', `/v1/approvals/${id}/approve`),
    reject: (id: string) => request<any>('POST', `/v1/approvals/${id}/reject`),
  },
  credentials: {
    list: () => request<any>('GET', '/v1/credentials'),
    create: (data: any) => request<any>('POST', '/v1/credentials', data),
    reveal: (id: string) => request<any>('POST', `/v1/credentials/${id}/reveal`),
    rotate: (id: string, data: any) => request<any>('POST', `/v1/credentials/${id}/rotate`, data),
    delete: (id: string) => request<any>('DELETE', `/v1/credentials/${id}`),
  },
  audit: {
    search: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<any>('GET', `/v1/audit${qs}`);
    },
    export: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<any>('GET', `/v1/audit/export${qs}`);
    },
  },
  org: {
    get: () => request<any>('GET', '/v1/org'),
    update: (data: any) => request<any>('PATCH', '/v1/org', data),
    members: () => request<any>('GET', '/v1/org/members'),
    invite: (email: string) => request<any>('POST', '/v1/auth/invite', { email }),
    rotateApiKey: () => request<any>('POST', '/v1/org/api-key/rotate'),
  },
  auth: {
    signup: (data: any) => request<any>('POST', '/v1/auth/signup', data),
    login: (data: any) => request<any>('POST', '/v1/auth/login', data),
    invite: (data: any) => request<any>('POST', '/v1/auth/invite', data),
    refresh: () => request<any>('POST', '/v1/auth/refresh'),
  },
  teams: {
    list: () => request<any>('GET', '/v1/teams'),
    create: (data: any) => request<any>('POST', '/v1/teams', data),
  },
};
