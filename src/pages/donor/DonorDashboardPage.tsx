import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrainCircuit, Leaf, PackageCheck, PlusCircle, Utensils } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Button,
  Card,
  CardHeader,
  DonationStatusBadge,
  EmptyState,
  ErrorState,
  LoadingState,
  SafetyStatusBadge,
  StatCard,
} from '@/components/ui';
import { useAuth, useAsyncResource, useToast } from '@/hooks';
import { donationService } from '@/services/donationService';
import { predictionService } from '@/services/platformServices';
import { formatCategory, formatDateTime, formatRelativeDeadline } from '@/utils/formatters';
import { DonationStatus } from '@/types';

export const DonorDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<'all' | DonationStatus>('all');

  const {
    data: donations,
    isLoading: loadingDonations,
    error: donationsError,
    reload: reloadDonations,
  } = useAsyncResource(() => donationService.getDonations(), []);

  const { data: stats, isLoading: loadingStats } = useAsyncResource(
    () => donationService.getDonorStats(user?.id),
    [user?.id]
  );

  const { data: quickPrediction } = useAsyncResource(
    () =>
      predictionService.predictSurplus({
        donorCategory: user?.donorType || 'catering',
        dayOfWeek: 'Friday',
        expectedCovers: 320,
        historicalAvgSurplusKg: 34,
        isWeekendOrHoliday: false,
        weatherCondition: 'clear',
        specialEventActive: false,
      }),
    [user?.donorType]
  );

  const myDonations = useMemo(() => {
    const list = donations ?? [];
    if (statusFilter === 'all') return list;
    return list.filter((d) => d.status === statusFilter);
  }, [donations, statusFilter]);

  const handleCancel = async (id: string) => {
    try {
      await donationService.cancelDonation(id);
      showToast({ variant: 'info', title: 'Donation listing cancelled' });
      await reloadDonations();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Unable to cancel listing',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <DashboardLayout
      title="Donor Command Center"
      subtitle={`Welcome back, ${user?.organizationName || user?.name}`}
      actions={
        <Link to="/donor/donations/new">
          <Button size="sm" leftIcon={<PlusCircle className="h-4 w-4" />}>
            Add Donation
          </Button>
        </Link>
      }
    >
      {loadingDonations || loadingStats ? (
        <LoadingState message="Loading donor metrics and donations..." />
      ) : donationsError ? (
        <ErrorState message={donationsError} onRetry={reloadDonations} />
      ) : (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Food Rescued"
              value={`${stats?.totalKgRescued ?? 0} kg`}
              sublabel={`${stats?.totalDonations ?? 0} total listings`}
              icon={<PackageCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Meals Redistributed"
              value={stats?.totalMealsServed ?? 0}
              sublabel="Estimated community servings"
              icon={<Utensils className="h-5 w-5" />}
              accent="emerald"
            />
            <StatCard
              label="Active Listings"
              value={stats?.activeListings ?? 0}
              sublabel="Awaiting claim or in transit"
              icon={<PlusCircle className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              label="Est. CO₂e Avoided"
              value={`${stats?.co2AvoidedKg ?? 0} kg`}
              sublabel="2.5 kg CO₂e per kg rescued"
              icon={<Leaf className="h-5 w-5" />}
            />
          </div>

          {/* Surplus Prediction Summary + Quick Action */}
          <Card className="border-[#C5DAC0] bg-[#F4F8F2]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14532D] text-white">
                  <BrainCircuit className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-[#14532D]">
                      Today&apos;s Surplus Forecast Summary
                    </h2>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#14532D]">
                      {quickPrediction?.sourceLabel === 'live_api'
                        ? 'Live Model'
                        : 'Sample Baseline'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#18181B]">
                    Estimated surplus:{' '}
                    <strong>{quickPrediction?.predictedSurplusKg ?? '--'} kg</strong> (
                    {quickPrediction?.predictedServings ?? '--'} servings).{' '}
                    {quickPrediction?.recommendedAction}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link to="/predictions">
                  <Button variant="outline" size="sm">
                    Open ML Forecaster
                  </Button>
                </Link>
                <Link to="/donor/donations/new">
                  <Button size="sm">Log Surplus Now</Button>
                </Link>
              </div>
            </div>
          </Card>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Monthly Rescue Trend"
                description="Kilograms rescued per month across completed batches"
              />
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats?.monthlyTrends ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D2" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#52525B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#52525B' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="kgRescued"
                      name="Rescued (kg)"
                      stroke="#14532D"
                      fill="#DCE8D8"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Food Categories Breakdown"
                description="Distribution by donated food category (kg)"
              />
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.categoryBreakdown ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D2" />
                    <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#52525B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#52525B' }} />
                    <Tooltip />
                    <Bar dataKey="kg" name="Weight (kg)" fill="#10B981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Recent Donations */}
          <Card>
            <CardHeader
              title="Recent Donations"
              description="Track safety checks, NGO claims, and pickup progress"
              action={
                <select
                  aria-label="Filter donations by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | DonationStatus)}
                  className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B]"
                >
                  <option value="all">All Statuses</option>
                  <option value="listed">Listed</option>
                  <option value="claimed">Claimed</option>
                  <option value="in_transit">In Transit</option>
                  <option value="delivered">Delivered</option>
                  <option value="expired">Expired</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              }
            />

            {myDonations.length === 0 ? (
              <EmptyState
                title="No matching donations"
                description="Create a new food surplus listing or adjust the status filter."
                action={
                  <Link to="/donor/donations/new">
                    <Button size="sm">Create Donation</Button>
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E7E2D2] text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      <th className="py-3 pr-4">Food Item</th>
                      <th className="py-3 pr-4">Quantity</th>
                      <th className="py-3 pr-4">Deadline</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Safety</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F0E6]">
                    {myDonations.map((don) => {
                      const deadline = formatRelativeDeadline(don.expiryDeadline);
                      return (
                        <tr key={don.id} className="hover:bg-[#FAF9F4]/60">
                          <td className="py-3.5 pr-4">
                            <Link
                              to={`/donations/${don.id}`}
                              className="font-medium text-[#18181B] hover:text-[#14532D] hover:underline"
                            >
                              {don.foodName}
                            </Link>
                            <p className="text-xs text-[#71717A]">
                              {formatCategory(don.category)} · Listed {formatDateTime(don.createdAt)}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4 tabular-nums">
                            <span className="font-medium text-[#18181B]">{don.quantityKg} kg</span>
                            <span className="block text-xs text-[#71717A]">
                              {don.servings} servings
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 text-xs">
                            <span
                              className={
                                deadline.isExpired
                                  ? 'font-semibold text-red-600'
                                  : deadline.isUrgent
                                    ? 'font-medium text-amber-700'
                                    : 'text-[#52525B]'
                              }
                            >
                              {deadline.label}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4">
                            <DonationStatusBadge status={don.status} />
                          </td>
                          <td className="py-3.5 pr-4">
                            <SafetyStatusBadge status={don.safetyStatus} />
                          </td>
                          <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                            <Link to={`/donations/${don.id}`}>
                              <Button variant="outline" size="sm">
                                Details
                              </Button>
                            </Link>
                            {don.status === 'listed' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void handleCancel(don.id)}
                              >
                                Cancel
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
};
