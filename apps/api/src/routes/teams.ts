import type { FastifyInstance, FastifyRequest } from 'fastify';
import { badRequest, notFound } from '../lib/errors.js';

export async function teamRoutes(app: FastifyInstance) {
  app.get('/teams', async (request: FastifyRequest) => {
    const { data } = await app.supabaseAdmin
      .from('teams')
      .select('*')
      .eq('org_id', request.user.org_id)
      .order('name');
    return { data: data || [] };
  });

  app.post('/teams', async (request: FastifyRequest) => {
    const { name } = request.body as { name: string };
    if (!name) throw badRequest('name is required');

    const { data, error } = await app.supabaseAdmin
      .from('teams')
      .insert({ org_id: request.user.org_id, name })
      .select()
      .single();
    if (error) throw badRequest(error.message);
    return data;
  });

  app.patch('/teams/:teamId', async (request: FastifyRequest) => {
    const { teamId } = request.params as { teamId: string };
    const body = request.body as Record<string, unknown>;

    const { data, error } = await app.supabaseAdmin
      .from('teams')
      .update(body)
      .eq('id', teamId)
      .eq('org_id', request.user.org_id)
      .select()
      .single();
    if (error || !data) throw notFound('Team not found');
    return data;
  });

  app.delete('/teams/:teamId', async (request: FastifyRequest) => {
    const { teamId } = request.params as { teamId: string };
    const { error } = await app.supabaseAdmin
      .from('teams')
      .delete()
      .eq('id', teamId)
      .eq('org_id', request.user.org_id);
    if (error) throw notFound('Team not found');
    return { message: 'Team deleted' };
  });
}
