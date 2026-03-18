'use client';

import { useState, useEffect } from 'react';
import { OverviewStats } from '@/components/dashboard/overview-stats';
import { LiveRunFeed } from '@/components/dashboard/live-run-feed';
import { Card, CardHeader, CardBody } from '@/components/ui/card';
import { SkeletonCard } from '@/components/ui/skeleton';
import { api } from '@/lib/api';

export default function DashboardPage() {
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.dashboard.overview()
      .then(setOverview)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : overview ? (
        <OverviewStats stats={overview} />
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold">Recent Activity</h2></CardHeader>
          <CardBody><LiveRunFeed /></CardBody>
        </Card>
        <Card>
          <CardHeader><h2 className="font-semibold">Overview</h2></CardHeader>
          <CardBody>
            {overview && (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">Success Rate (7d)</span><span className="font-medium">{overview.success_rate_7d}%</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Runs This Week</span><span className="font-medium">{overview.runs_this_week}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Active Agents</span><span className="font-medium">{overview.active_agents}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Error Rate (24h)</span><span className="font-medium">{overview.error_rate_24h}%</span></div>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
