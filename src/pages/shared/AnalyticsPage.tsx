import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Clock, Download, Leaf, PackageCheck, Utensils } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Button,
  Card,
  CardHeader,
  ErrorState,
  LoadingState,
  StatCard,
} from '@/components/ui';
import { useAsyncResource, useToast } from '@/hooks';
import { analyticsService } from '@/services/platformServices';
import { AnalyticsDateRange } from '@/types';

const PIE_COLORS = ['#14532D', '#10B981', '#5C9655', '#D97706', '#6B7280'];

export const AnalyticsPage: React.FC = () => {
  const { showToast } = useToast();
  const [dateRange, setDateRange] = useState<AnalyticsDateRange>('30d');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const {
    data: overview,
    isLoading,
    error,
    reload,
  } = useAsyncResource(
    () => analyticsService.getOverview(dateRange, categoryFilter),
    [dateRange, categoryFilter]
  );

  const exportCsv = () => {
    if (!overview) return;
    const rows = [
      ['Period', 'Rescued (kg)', 'Predicted Surplus (kg)', 'Meals'],
      ...overview.timeSeries.map((pt) => [
        pt.label,
        String(pt.rescuedKg),
        String(pt.predictedSurplusKg),
        String(pt.meals),
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `replate-analytics-${dateRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({ variant: 'success', title: 'Analytics CSV exported' });
  };

  return (
    <DashboardLayout
      title="Impact & Operations Analytics"
      subtitle="Track rescue throughput, donor safety compliance, and NGO turnaround."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter analytics date range"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as AnalyticsDateRange)}
            className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="12m">Last 12 Months</option>
          </select>
          <select
            aria-label="Filter analytics category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="all">All Categories</option>
            <option value="cooked">Cooked Meals</option>
            <option value="produce">Fresh Produce</option>
            <option value="bakery">Bakery & Pastry</option>
            <option value="dairy">Dairy & Chilled</option>
          </select>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={exportCsv}
            disabled={!overview}
          >
            Export CSV
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <LoadingState message="Aggregating rescue analytics..." />
      ) : error || !overview ? (
        <ErrorState message={error || 'Unable to load analytics.'} onRetry={reload} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Rescued Volume"
              value={`${overview.kpis.totalRescuedKg} kg`}
              icon={<PackageCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Meals Redistributed"
              value={overview.kpis.mealsRedistributed}
              icon={<Utensils className="h-5 w-5" />}
              accent="emerald"
            />
            <StatCard
              label="Avg Match Time"
              value={`${overview.kpis.avgMatchTimeMins} min`}
              icon={<Clock className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              label="Waste Capture Rate"
              value={`${overview.kpis.wasteReductionRatePct}%`}
              icon={<Leaf className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Rescued vs. Predicted Surplus"
                description="Volume trends over selected window"
              />
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={overview.timeSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D2" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#52525B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#52525B' }} />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="rescuedKg"
                      name="Rescued (kg)"
                      stroke="#14532D"
                      strokeWidth={2.5}
                    />
                    <Line
                      type="monotone"
                      dataKey="predictedSurplusKg"
                      name="Predicted Surplus (kg)"
                      stroke="#10B981"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Category Share"
                description="Redistributed weight by food type"
              />
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={overview.categoryDistribution}
                      dataKey="valueKg"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={95}
                      paddingAngle={3}
                    >
                      {overview.categoryDistribution.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Meals Served per Period"
              description="Estimated meals delivered across verified NGO hubs"
            />
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.timeSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D2" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#52525B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#52525B' }} />
                  <Tooltip />
                  <Bar dataKey="meals" name="Meals Served" fill="#14532D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Donor & NGO Performance Tables */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Donor Performance" />
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E7E2D2] text-xs uppercase text-[#71717A]">
                      <th className="py-2 pr-3">Organization</th>
                      <th className="py-2 pr-3">Batches</th>
                      <th className="py-2 pr-3">Total (kg)</th>
                      <th className="py-2">Safety %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F0E6]">
                    {overview.donorPerformance.map((d) => (
                      <tr key={d.donorId}>
                        <td className="py-2.5 pr-3 font-medium">{d.name}</td>
                        <td className="py-2.5 pr-3 tabular-nums">{d.donationsCount}</td>
                        <td className="py-2.5 pr-3 tabular-nums">{d.totalKg} kg</td>
                        <td className="py-2.5 font-semibold text-emerald-700 tabular-nums">
                          {d.safetyCompliancePct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card>
              <CardHeader title="NGO Hub Performance" />
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E7E2D2] text-xs uppercase text-[#71717A]">
                      <th className="py-2 pr-3">NGO Hub</th>
                      <th className="py-2 pr-3">Claims</th>
                      <th className="py-2 pr-3">Received (kg)</th>
                      <th className="py-2">Avg Turnaround</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F0E6]">
                    {overview.ngoPerformance.map((n) => (
                      <tr key={n.ngoId}>
                        <td className="py-2.5 pr-3 font-medium">{n.name}</td>
                        <td className="py-2.5 pr-3 tabular-nums">{n.claimsCompleted}</td>
                        <td className="py-2.5 pr-3 tabular-nums">{n.totalKgReceived} kg</td>
                        <td className="py-2.5 text-[#52525B] tabular-nums">
                          {n.avgTurnaroundMins} mins
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
