import type { FastifyInstance, FastifyRequest } from 'fastify';
import { badRequest, notFound, forbidden } from '../lib/errors.js';
import { encrypt, decrypt } from '../lib/encryption.js';

export async function credentialRoutes(app: FastifyInstance) {
  // GET /credentials
  app.get('/credentials', async (request: FastifyRequest) => {
    const { data } = await app.supabaseAdmin
      .from('credentials')
      .select('id, org_id, name, service, agent_ids, rotated_at, expires_at, created_by, created_at, updated_at')
      .eq('org_id', request.user.org_id)
      .order('created_at', { ascending: false });
    return { data: data || [] };
  });

  // POST /credentials
  app.post('/credentials', async (request: FastifyRequest) => {
    const body = request.body as Record<string, unknown>;
    if (!body.name || !body.service || !body.value) throw badRequest('name, service, and value are required');

    const masterKey = process.env.VAULT_MASTER_KEY;
    if (!masterKey) throw badRequest('Vault not configured');

    const encryptedValue = encrypt(body.value as string, masterKey);

    const { data, error } = await app.supabaseAdmin
      .from('credentials')
      .insert({
        org_id: request.user.org_id,
        name: body.name,
        service: body.service,
        encrypted_value: JSON.stringify(encryptedValue),
        agent_ids: body.agent_ids || [],
        created_by: request.user.type === 'jwt' ? request.user.id : null,
      })
      .select('id, name, service, agent_ids, created_at')
      .single();
    if (error) throw badRequest(error.message);
    return data;
  });

  // GET /credentials/:credId
  app.get('/credentials/:credId', async (request: FastifyRequest) => {
    const { credId } = request.params as { credId: string };
    const { data } = await app.supabaseAdmin
      .from('credentials')
      .select('id, org_id, name, service, agent_ids, rotated_at, expires_at, created_by, created_at, updated_at')
      .eq('id', credId)
      .eq('org_id', request.user.org_id)
      .single();
    if (!data) throw notFound('Credential not found');
    return data;
  });

  // POST /credentials/:credId/reveal
  app.post('/credentials/:credId/reveal', async (request: FastifyRequest) => {
    if (request.user.role !== 'owner' && request.user.role !== 'admin') throw forbidden();

    const { credId } = request.params as { credId: string };
    const masterKey = process.env.VAULT_MASTER_KEY;
    if (!masterKey) throw badRequest('Vault not configured');

    const { data } = await app.supabaseAdmin
      .from('credentials')
      .select('encrypted_value')
      .eq('id', credId)
      .eq('org_id', request.user.org_id)
      .single();
    if (!data) throw notFound('Credential not found');

    const parsed = JSON.parse(data.encrypted_value);
    const value = decrypt(parsed.ciphertext, parsed.iv, parsed.tag, masterKey);
    return { value };
  });

  // PATCH /credentials/:credId
  app.patch('/credentials/:credId', async (request: FastifyRequest) => {
    const { credId } = request.params as { credId: string };
    const body = request.body as Record<string, unknown>;
    const updateData: Record<string, unknown> = {};

    if (body.name) updateData.name = body.name;
    if (body.service) updateData.service = body.service;
    if (body.agent_ids) updateData.agent_ids = body.agent_ids;

    if (body.value) {
      const masterKey = process.env.VAULT_MASTER_KEY;
      if (!masterKey) throw badRequest('Vault not configured');
      updateData.encrypted_value = JSON.stringify(encrypt(body.value as string, masterKey));
      updateData.rotated_at = new Date().toISOString();
    }

    const { data, error } = await app.supabaseAdmin
      .from('credentials')
      .update(updateData)
      .eq('id', credId)
      .eq('org_id', request.user.org_id)
      .select('id, name, service, agent_ids, rotated_at, created_at, updated_at')
      .single();
    if (error || !data) throw notFound('Credential not found');
    return data;
  });

  // DELETE /credentials/:credId
  app.delete('/credentials/:credId', async (request: FastifyRequest) => {
    const { credId } = request.params as { credId: string };
    await app.supabaseAdmin
      .from('credentials')
      .delete()
      .eq('id', credId)
      .eq('org_id', request.user.org_id);
    return { message: 'Credential deleted' };
  });

  // POST /credentials/:credId/rotate
  app.post('/credentials/:credId/rotate', async (request: FastifyRequest) => {
    if (request.user.role !== 'owner' && request.user.role !== 'admin') throw forbidden();

    const { credId } = request.params as { credId: string };
    const body = request.body as { value: string };
    if (!body.value) throw badRequest('new value is required');

    const masterKey = process.env.VAULT_MASTER_KEY;
    if (!masterKey) throw badRequest('Vault not configured');

    const { data, error } = await app.supabaseAdmin
      .from('credentials')
      .update({
        encrypted_value: JSON.stringify(encrypt(body.value, masterKey)),
        rotated_at: new Date().toISOString(),
      })
      .eq('id', credId)
      .eq('org_id', request.user.org_id)
      .select('id, name, service, rotated_at')
      .single();
    if (error || !data) throw notFound('Credential not found');
    return data;
  });
}
