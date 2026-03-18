import fp from 'fastify-plugin';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

declare module 'fastify' {
  interface FastifyInstance {
    supabaseAdmin: SupabaseClient;
  }
  interface FastifyRequest {
    supabase: SupabaseClient;
  }
}

export const supabasePlugin = fp(async (app: FastifyInstance) => {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.SUPABASE_ANON_KEY;

  if (!url || !serviceRoleKey || !anonKey) {
    app.log.warn('Supabase env vars not set — using mock mode');
  }

  const supabaseAdmin = createClient(url || 'http://localhost:54321', serviceRoleKey || 'mock', {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  app.decorate('supabaseAdmin', supabaseAdmin);

  app.decorateRequest('supabase', null as unknown as SupabaseClient);

  app.addHook('preHandler', async (request: FastifyRequest) => {
    const authHeader = request.headers.authorization;
    const token = authHeader?.replace('Bearer ', '') || '';

    if (token && !token.startsWith('warden_')) {
      request.supabase = createClient(url || 'http://localhost:54321', anonKey || 'mock', {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
    } else {
      request.supabase = supabaseAdmin;
    }
  });
});
