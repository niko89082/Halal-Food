import type { FastifyInstance, FastifyRequest } from 'fastify';
import { badRequest, notFound } from '../lib/errors.js';

export async function alertRoutes(app: FastifyInstance) {
  // GET /alerts/rules
  app.get('/rules', async (request: FastifyRequest) => {
    const { data } = await app.supabaseAdmin
      .from('alert_rules')
      .select('*')
      .eq('org_id', request.user.org_id)
      .order('created_at', { ascending: false });
    return { data: data || [] };
  });

  // POST /alerts/rules
  app.post('/rules', async (request: FastifyRequest) => {
    const body = request.body as Record<string, unknown>;
    if (!body.name || !body.type) throw badRequest('name and type are required');

    const { data, error } = await app.supabaseAdmin
      .from('alert_rules')
      .insert({
        org_id: request.user.org_id,
        name: body.name,
        type: body.type,
        config: body.config || {},
        agent_id: body.agent_id || null,
        slack_webhook_url: body.slack_webhook_url || null,
      })
      .select()
      .single();
    if (error) throw badRequest(error.message);
    return data;
  });

  // PATCH /alerts/rules/:ruleId
  app.patch('/rules/:ruleId', async (request: FastifyRequest) => {
    const { ruleId } = request.params as { ruleId: string };
    const body = request.body as Record<string, unknown>;

    const { data, error } = await app.supabaseAdmin
      .from('alert_rules')
      .update(body)
      .eq('id', ruleId)
      .eq('org_id', request.user.org_id)
      .select()
      .single();
    if (error || !data) throw notFound('Rule not found');
    return data;
  });

  // DELETE /alerts/rules/:ruleId
  app.delete('/rules/:ruleId', async (request: FastifyRequest) => {
    const { ruleId } = request.params as { ruleId: string };
    await app.supabaseAdmin
      .from('alert_rules')
      .delete()
      .eq('id', ruleId)
      .eq('org_id', request.user.org_id);
    return { message: 'Rule deleted' };
  });

  // GET /alerts/events
  app.get('/events', async (request: FastifyRequest) => {
    const query = request.query as Record<string, string>;
    const page = parseInt(query.page || '1');
    const limit = parseInt(query.limit || '20');
    const offset = (page - 1) * limit;

    let q = app.supabaseAdmin
      .from('alert_events')
      .select('*, alert_rules(name, type)', { count: 'exact' })
      .eq('org_id', request.user.org_id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (query.severity) q = q.eq('severity', query.severity);
    if (query.acknowledged === 'false') q = q.eq('acknowledged', false);

    const { data, count } = await q;
    return { data: data || [], total: count || 0, page, limit, has_more: (count || 0) > offset + limit };
  });

  // POST /alerts/events/:eventId/acknowledge
  app.post('/events/:eventId/acknowledge', async (request: FastifyRequest) => {
    const { eventId } = request.params as { eventId: string };
    const { data, error } = await app.supabaseAdmin
      .from('alert_events')
      .update({ acknowledged: true, acknowledged_by: request.user.id })
      .eq('id', eventId)
      .eq('org_id', request.user.org_id)
      .select()
      .single();
    if (error || !data) throw notFound('Event not found');
    return data;
  });
}
