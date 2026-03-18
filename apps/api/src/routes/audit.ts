import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { badRequest } from '../lib/errors.js';

export async function auditRoutes(app: FastifyInstance) {
  // GET /audit
  app.get('/audit', async (request: FastifyRequest) => {
    const query = request.query as Record<string, string>;
    const page = parseInt(query.page || '1');
    const limit = parseInt(query.limit || '50');
    const offset = (page - 1) * limit;

    let q = app.supabaseAdmin
      .from('audit_logs')
      .select('*', { count: 'exact' })
      .eq('org_id', request.user.org_id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (query.event) q = q.eq('event', query.event);
    if (query.actor_type) q = q.eq('actor_type', query.actor_type);
    if (query.actor_id) q = q.eq('actor_id', query.actor_id);
    if (query.resource_type) q = q.eq('resource_type', query.resource_type);
    if (query.resource_id) q = q.eq('resource_id', query.resource_id);
    if (query.date_from) q = q.gte('created_at', query.date_from);
    if (query.date_to) q = q.lte('created_at', query.date_to);

    const { data, count, error } = await q;
    if (error) throw badRequest(error.message);
    return { data: data || [], total: count || 0, page, limit, has_more: (count || 0) > offset + limit };
  });

  // GET /audit/export
  app.get('/audit/export', async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as Record<string, string>;
    const format = query.format || 'json';

    let q = app.supabaseAdmin
      .from('audit_logs')
      .select('*')
      .eq('org_id', request.user.org_id)
      .order('created_at', { ascending: false })
      .limit(10000);

    if (query.event) q = q.eq('event', query.event);
    if (query.date_from) q = q.gte('created_at', query.date_from);
    if (query.date_to) q = q.lte('created_at', query.date_to);

    const { data } = await q;
    const logs = data || [];

    if (format === 'csv') {
      const headers = 'id,timestamp,event,actor_type,actor_id,resource_type,resource_id\n';
      const rows = logs.map(l => `${l.id},${l.created_at},${l.event},${l.actor_type},${l.actor_id},${l.resource_type},${l.resource_id || ''}`).join('\n');
      reply.header('Content-Type', 'text/csv');
      reply.header('Content-Disposition', 'attachment; filename=audit_log.csv');
      return headers + rows;
    }

    return { data: logs };
  });
}
