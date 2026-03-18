import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { generateApiKey, hashApiKey } from '../lib/api-key.js';
import { badRequest } from '../lib/errors.js';

export async function authRoutes(app: FastifyInstance) {
  // POST /auth/signup
  app.post('/signup', {
    config: { skipAuth: true, rateLimit: { max: 5, timeWindow: '1 minute' } },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { email, password, org_name } = request.body as { email: string; password: string; org_name?: string };
    if (!email || !password) throw badRequest('email and password are required');

    // Create user
    const { data: authData, error: authError } = await app.supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (authError) throw badRequest(authError.message);

    const userId = authData.user.id;
    const apiKey = generateApiKey();

    // Auto-generate org name and slug from email if not provided
    const effectiveOrgName = org_name?.trim() || 'My Workspace';
    const emailPrefix = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const slug = org_name
      ? org_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      : `${emailPrefix}-${randomSuffix}`;

    // Create organization
    const { data: org, error: orgError } = await app.supabaseAdmin
      .from('organizations')
      .insert({ name: effectiveOrgName, slug, api_key_hash: hashApiKey(apiKey) })
      .select()
      .single();
    if (orgError) throw badRequest(orgError.message);

    // Create/update profile (trigger may have created one without org_id)
    const { error: profileError } = await app.supabaseAdmin
      .from('profiles')
      .upsert(
        { id: userId, org_id: org.id, display_name: email.split('@')[0], role: 'owner' },
        { onConflict: 'id' }
      );
    if (profileError) throw badRequest(profileError.message);

    // Sign in to get session
    const { data: session } = await app.supabaseAdmin.auth.signInWithPassword({ email, password });

    reply.status(201).send({
      user: { id: userId, email },
      org: { id: org.id, name: org.name, slug: org.slug },
      api_key: apiKey,
      session: session.session,
    });
  });

  // POST /auth/login
  app.post('/login', {
    config: { skipAuth: true, rateLimit: { max: 10, timeWindow: '1 minute' } },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { email, password } = request.body as { email: string; password: string };
    if (!email || !password) throw badRequest('email and password are required');

    const { data, error } = await app.supabaseAdmin.auth.signInWithPassword({ email, password });
    if (error) throw badRequest(error.message);

    reply.send({ session: data.session, user: data.user });
  });

  // POST /auth/invite
  app.post('/invite', async (request: FastifyRequest, reply: FastifyReply) => {
    const { email } = request.body as { email: string };
    if (!email) throw badRequest('email is required');

    const { error } = await app.supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      data: { org_id: request.user.org_id },
    });
    if (error) throw badRequest(error.message);

    reply.send({ message: 'Invitation sent' });
  });

  // POST /auth/refresh
  app.post('/refresh', { config: { skipAuth: true } }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { refresh_token } = request.body as { refresh_token: string };
    if (!refresh_token) throw badRequest('refresh_token is required');

    const { data, error } = await app.supabaseAdmin.auth.refreshSession({ refresh_token });
    if (error) throw badRequest(error.message);

    reply.send({ session: data.session });
  });
}
