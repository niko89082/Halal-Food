import { Queue, type ConnectionOptions } from 'bullmq';
import { getRedis } from './redis.js';

function createQueue(name: string): Queue | null {
  const connection = getRedis();
  if (!connection) return null;
  return new Queue(name, { connection: connection as unknown as ConnectionOptions });
}

export const alertEvaluationQueue = createQueue('alert-evaluation');
export const slackNotificationQueue = createQueue('slack-notification');
