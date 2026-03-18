import { WardenClient } from './client.js';
import { WardenRun } from './run.js';
import { WardenNetworkError, WardenPermissionError } from './errors.js';
import type { AgentOptions, StartRunOptions, PermissionCheckResult, LogActionInput, RunResults } from './types.js';

interface CacheEntry {
  result: PermissionCheckResult;
  expiry: number;
}

/**
 * High-level agent class matching the Warden spec.
 *
 * ```ts
 * const agent = new Agent({
 *   id: 'email-responder',
 *   apiKey: 'wdn_live_xxxx',
 *   owner: 'support-team',
 *   permissions: ['gmail.read', 'gmail.send'],
 * });
 *
 * await agent.run('handle inbox', async (run) => {
 *   await myAgentLogic();
 *   run.log({ action: 'sent 3 replies', cost: 0.04 });
 * });
 * ```
 */
export class Agent {
  readonly id: string;
  readonly owner?: string;
  readonly permissions?: string[];
  readonly spendLimit?: number;

  private client: WardenClient;
  private offlineMode: 'fail-open' | 'fail-closed';
  private cacheTtl: number;
  private permissionCache = new Map<string, CacheEntry>();

  constructor(options: AgentOptions) {
    this.id = options.id;
    this.owner = options.owner;
    this.permissions = options.permissions;
    this.spendLimit = options.spendLimit;
    this.offlineMode = options.offlineMode ?? 'fail-open';
    this.cacheTtl = options.permissionCacheTtlMs ?? 60_000;

    this.client = new WardenClient({
      apiKey: options.apiKey,
      baseUrl: options.baseUrl,
    });
  }

  /**
   * Execute a tracked run with automatic lifecycle management.
   * The callback receives a WardenRun. On clean return, the run is
   * auto-completed. If the callback throws, the run is auto-failed.
   */
  async run(task: string, fn: (run: WardenRun) => Promise<void>): Promise<void>;
  async run(task: string, options: StartRunOptions, fn: (run: WardenRun) => Promise<void>): Promise<void>;
  async run(
    task: string,
    optionsOrFn: StartRunOptions | ((run: WardenRun) => Promise<void>),
    maybeFn?: (run: WardenRun) => Promise<void>,
  ): Promise<void> {
    let opts: StartRunOptions;
    let fn: (run: WardenRun) => Promise<void>;

    if (typeof optionsOrFn === 'function') {
      opts = { task };
      fn = optionsOrFn;
    } else {
      opts = { ...optionsOrFn, task };
      fn = maybeFn!;
    }

    const run = await this.client.startRun(this.id, opts);
    try {
      await fn(run);
      if (!run.isCompleted) {
        await run.complete();
      }
    } catch (error) {
      if (!run.isCompleted) {
        await run.fail(error instanceof Error ? error : String(error)).catch(() => {});
      }
      throw error;
    }
  }

  /**
   * Check permissions before executing an action. Uses an in-memory cache
   * with configurable TTL. Falls back to cached results or fail-open/fail-closed
   * when the API is unreachable.
   *
   * Throws WardenPermissionError if the action is denied.
   * Returns the PermissionCheckResult (including approval_id if require_approval).
   */
  async checkPermission(resource: string, action: string): Promise<PermissionCheckResult> {
    const cacheKey = `${resource}:${action}`;

    // Check in-memory cache
    const cached = this.permissionCache.get(cacheKey);
    if (cached && cached.expiry > Date.now()) {
      return this.handleResult(cached.result, resource, action);
    }

    try {
      const result = await this.client.checkPermission(this.id, resource, action);

      // Cache the result
      this.permissionCache.set(cacheKey, {
        result,
        expiry: Date.now() + this.cacheTtl,
      });

      return this.handleResult(result, resource, action);
    } catch (error) {
      if (error instanceof WardenNetworkError) {
        // Offline fallback: use stale cache if available
        if (cached) {
          return this.handleResult(cached.result, resource, action);
        }

        // No cache — apply offline mode policy
        if (this.offlineMode === 'fail-open') {
          return { effect: 'allow', reason: 'Warden API unreachable — fail-open' };
        } else {
          throw new WardenPermissionError(
            resource,
            action,
            'Warden API unreachable and no cached permission — fail-closed',
          );
        }
      }
      throw error;
    }
  }

  /** Access the underlying low-level client. */
  getClient(): WardenClient {
    return this.client;
  }

  private handleResult(
    result: PermissionCheckResult,
    resource: string,
    action: string,
  ): PermissionCheckResult {
    if (result.effect === 'deny') {
      throw new WardenPermissionError(resource, action, result.reason || 'Denied');
    }
    return result;
  }
}
