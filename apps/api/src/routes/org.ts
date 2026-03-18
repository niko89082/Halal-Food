import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { generateApiKey, hashApiKey } from '../lib/api-key.js';
import { forbidden, notFound } from '../lib/errors.js';

export async function orgRoutes(app: FastifyInstance) {
  // GET /org
  app.get('/', async (request: FastifyRequest) => {
    const { data: org } = await app.supabaseAdmin
      .from('organizations')
      .select('*')
      .eq('id', request.user.org_id)
      .single();
    if (!org) throw notFound('Organization not found');
    return org;
  });

  // PATCH /org
  app.patch('/', async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.user.role !== 'owner' && request.user.role !== 'admin') throw forbidden();
    const updates = request.body as Record<string, unknown>;

    const { data, error } = await app.supabaseAdmin
      .from('organizations')
      .update(updates)
      .eq('id', request.user.org_id)
      .select()
      .single();
    if (error) throw notFound(error.message);
    return data;
  });

  // GET /org/members
  app.get('/members', async (request: FastifyRequest) => {
    const { data } = await app.supabaseAdmin
      .from('profiles')
      .select('id, display_name, role, created_at')
      .eq('org_id', request.user.org_id)
      .order('created_at');
    return { data: data || [] };
  });

  // POST /org/api-key/rotate
  app.post('/api-key/rotate', async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.user.role !== 'owner' && request.user.role !== 'admin') throw forbidden();

    const apiKey = generateApiKey();
    await app.supabaseAdmin
      .from('organizations')
      .update({ api_key_hash: hashApiKey(apiKey) })
      .eq('id', request.user.org_id);

    reply.send({ api_key: apiKey });
  });
}
