import { Card, CardBody } from '@/components/ui/card';
import { Bot, PlayCircle, Activity, DollarSign } from 'lucide-react';

interface Stat {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  change?: string;
}

export function OverviewStats({ stats }: { stats: { total_agents: number; active_runs: number; runs_today: number; total_cost_mtd: number } }) {
  const items: Stat[] = [
    { label: 'Total Agents', value: stats.total_agents, icon: <Bot className="h-5 w-5 text-primary" /> },
    { label: 'Active Runs', value: stats.active_runs, icon: <PlayCircle className="h-5 w-5 text-success" /> },
    { label: 'Runs Today', value: stats.runs_today, icon: <Activity className="h-5 w-5 text-warning" /> },
    { label: 'Cost MTD', value: `$${stats.total_cost_mtd.toFixed(2)}`, icon: <DollarSign className="h-5 w-5 text-gray-500" /> },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => (
        <Card key={item.label}>
          <CardBody className="flex items-center gap-4">
            <div className="rounded-lg bg-gray-50 p-3">{item.icon}</div>
            <div>
              <p className="text-sm text-gray-500">{item.label}</p>
              <p className="text-2xl font-bold text-gray-900">{item.value}</p>
            </div>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
