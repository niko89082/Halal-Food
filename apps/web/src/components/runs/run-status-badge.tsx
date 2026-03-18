import { Badge } from '@/components/ui/badge';

const statusMap: Record<string, { variant: 'success' | 'warning' | 'error' | 'info' | 'neutral'; label: string }> = {
  running: { variant: 'info', label: 'Running' },
  success: { variant: 'success', label: 'Success' },
  failed: { variant: 'error', label: 'Failed' },
  blocked: { variant: 'warning', label: 'Blocked' },
  timed_out: { variant: 'warning', label: 'Timed Out' },
};

export function RunStatusBadge({ status }: { status: string }) {
  const config = statusMap[status] || { variant: 'neutral' as const, label: status };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
