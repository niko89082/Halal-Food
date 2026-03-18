import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { authRoutes } from './routes/auth.js';
import { orgRoutes } from './routes/org.js';
import { agentRoutes } from './routes/agents.js';
import { teamRoutes } from './routes/teams.js';
import { runRoutes } from './routes/runs.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { alertRoutes } from './routes/alerts.js';
import { permissionRoutes } from './routes/permissions.js';
import { approvalRoutes } from './routes/approvals.js';
import { credentialRoutes } from './routes/credentials.js';
import { auditRoutes } from './routes/audit.js';
import { supabasePlugin } from './plugins/supabase.js';
import { authPlugin } from './plugins/auth.js';
import { errorHandler } from './lib/errors.js';

const app = Fastify({ logger: true });

// Global error handler
app.setErrorHandler(errorHandler);

// Plugins
await app.register(cors, {
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
});
await app.register(rateLimit, {
  global: false,
});
await app.register(supabasePlugin);
await app.register(authPlugin);

// Health check (no auth)
app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

// Routes
await app.register(authRoutes, { prefix: '/v1/auth' });
await app.register(orgRoutes, { prefix: '/v1/org' });
await app.register(agentRoutes, { prefix: '/v1' });
await app.register(teamRoutes, { prefix: '/v1' });
await app.register(runRoutes, { prefix: '/v1' });
await app.register(dashboardRoutes, { prefix: '/v1/dashboard' });
await app.register(alertRoutes, { prefix: '/v1/alerts' });
await app.register(permissionRoutes, { prefix: '/v1' });
await app.register(approvalRoutes, { prefix: '/v1' });
await app.register(credentialRoutes, { prefix: '/v1' });
await app.register(auditRoutes, { prefix: '/v1' });

const port = parseInt(process.env.PORT || '3001', 10);
const host = process.env.HOST || '0.0.0.0';

try {
  await app.listen({ port, host });
  console.log(`Warden API running on http://${host}:${port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
