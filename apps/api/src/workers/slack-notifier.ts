import { Worker } from 'bullmq';

const connection = process.env.REDIS_URL ? { url: process.env.REDIS_URL } : undefined;

export function startSlackNotifier() {
  if (!connection) {
    console.warn('REDIS_URL not set — slack notifier disabled');
    return;
  }

  const worker = new Worker('slack-notification', async (job) => {
    const { webhook_url, message, severity, agent_name, alert_type, dashboard_url } = job.data;
    if (!webhook_url) return;

    const colorMap: Record<string, string> = {
      critical: '#DC2626',
      warning: '#F59E0B',
      info: '#3B82F6',
    };

    const payload = {
      blocks: [
        {
          type: 'header',
          text: { type: 'plain_text', text: `🚨 Warden Alert: ${alert_type}` },
        },
        {
          type: 'section',
          fields: [
            { type: 'mrkdwn', text: `*Severity:*\n${severity}` },
            { type: 'mrkdwn', text: `*Agent:*\n${agent_name || 'All agents'}` },
          ],
        },
        {
          type: 'section',
          text: { type: 'mrkdwn', text: message },
        },
      ],
      attachments: [{ color: colorMap[severity] || '#6B7280' }],
    };

    await fetch(webhook_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }, { connection });

  return worker;
}
