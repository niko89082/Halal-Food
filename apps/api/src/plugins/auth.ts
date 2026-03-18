import fp from 'fastify-plugin';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { hashApiKey } from '../lib/api-key.js';
import { unauthorized } from '../lib/errors.js';

export interface RequestUser {
  id: string;
  email: string;
  org_id: string;
  role: string;
  type: 'jwt' | 'api_key';
}

declare module 'fastify' {
  interface FastifyRequest {
    user: RequestUser;
  }
  interface FastifyInstance {
    skipAuth: symbol;
  }
  interface FastifyContextConfig {
    skipAuth?: boolean;
  }
}

export const authPlugin = fp(async (app: FastifyInstance) => {
  const skipAuth = Symbol('skipAuth');
  app.decorate('skipAuth', skipAuth);

  app.decorateRequest('user', null as unknown as RequestUser);

  app.addHook('onRoute', (routeOptions) => {
    // Routes can opt out with config: { skipAuth: true }
    const config = routeOptions.config as unknown as Record<string, unknown> | undefined;
    if (config?.skipAuth) {
      (routeOptions as unknown as Record<string, unknown>)[skipAuth as unknown as string] = true;
    }
  });

  app.addHook('preHandler', async (request: FastifyRequest, _reply: FastifyReply) => {
    // Skip auth for health check
    if (request.url === '/health') return;

    // Skip auth for configured routes
    const routeConfig = request.routeOptions?.config as unknown as Record<string, unknown> | undefined;
    if (routeConfig?.skipAuth) return;

    const authHeader = request.headers.authorization;
    if (!authHeader) throw unauthorized('Missing authorization header');

    const token = authHeader.replace('Bearer ', '');
    if (!token) throw unauthorized('Missing token');

    // API key auth
    if (token.startsWith('warden_')) {
      const hash = hashApiKey(token);
      const { data: org, error } = await app.supabaseAdmin
        .from('organizations')
        .select('id, name, slug')
        .eq('api_key_hash', hash)
        .single();

      if (error || !org) throw unauthorized('Invalid API key');

      request.user = {
        id: 'api_key',
        email: '',
        org_id: org.id,
        role: 'admin',
        type: 'api_key',
      };
      return;
    }

    // JWT auth
    const { data: { user }, error } = await app.supabaseAdmin.auth.getUser(token);
    if (error || !user) throw unauthorized('Invalid or expired token');

    const { data: profile } = await app.supabaseAdmin
      .from('profiles')
      .select('org_id, role, display_name')
      .eq('id', user.id)
      .single();

    if (!profile?.org_id) throw unauthorized('Your account is not linked to an organization. Please contact support.');

    request.user = {
      id: user.id,
      email: user.email || '',
      org_id: profile.org_id,
      role: profile?.role || 'member',
      type: 'jwt',
    };
  });
});
