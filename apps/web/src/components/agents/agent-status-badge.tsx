import { Badge } from '@/components/ui/badge';

const statusMap: Record<string, { variant: 'success' | 'warning' | 'error' | 'neutral'; label: string }> = {
  active: { variant: 'success', label: 'Active' },
  paused: { variant: 'warning', label: 'Paused' },
  deprecated: { variant: 'neutral', label: 'Deprecated' },
  error: { variant: 'error', label: 'Error' },
};

export function AgentStatusBadge({ status }: { status: string }) {
  const config = statusMap[status] || { variant: 'neutral' as const, label: status };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
