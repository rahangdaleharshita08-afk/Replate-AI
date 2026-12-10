import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, MapPin, Package, Scale, Truck } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DonationStatusBadge,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  SafetyStatusBadge,
  StatCard,
} from '@/components/ui';
import { useAuth, useAsyncResource, useToast } from '@/hooks';
import { donationService } from '@/services/donationService';
import { ngoService } from '@/services/ngoService';
import { NgoCapacityFormValues, ngoCapacitySchema } from '@/utils/validationSchemas';
import { formatCategory, formatDateTime, formatRelativeDeadline } from '@/utils/formatters';

export const NgoDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'available' | 'claims' | 'history'>('available');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const {
    data: donations,
    isLoading: loadingDonations,
    error: donationsError,
    reload: reloadDonations,
  } = useAsyncResource(() => donationService.getDonations(), []);

  const { data: claims, reload: reloadClaims } = useAsyncResource(() => ngoService.getClaims(), []);
  const { data: distributions } = useAsyncResource(() => ngoService.getDistributions(), []);
  const { data: ngos, reload: reloadNgos } = useAsyncResource(() => ngoService.getNgos(), []);

  const myNgo = ngos?.[0];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NgoCapacityFormValues>({
    resolver: zodResolver(ngoCapacitySchema),
    values: {
      dailyCapacityKg: myNgo?.dailyCapacityKg ?? user?.ngoCapacityKg ?? 350,
      currentLoadKg: myNgo?.currentLoadKg ?? user?.ngoCurrentLoadKg ?? 145,
      pickupWindowStart: myNgo?.pickupWindowStart ?? '08:00',
      pickupWindowEnd: myNgo?.pickupWindowEnd ?? '21:00',
    },
  });

  const availableDonations = useMemo(() => {
    const list = (donations ?? []).filter((d) => d.status === 'listed');
    if (categoryFilter === 'all') return list;
    return list.filter((d) => d.category === categoryFilter);
  }, [donations, categoryFilter]);

  const handleClaim = async (donationId: string) => {
    setClaimingId(donationId);
    try {
      await ngoService.claimDonation(donationId, myNgo?.id || 'ngo-1');
      showToast({
        variant: 'success',
        title: 'Claim confirmed',
        description: 'Volunteer dispatch scheduled for pickup.',
      });
      await Promise.all([reloadDonations(), reloadClaims()]);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Claim blocked',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setClaimingId(null);
    }
  };

  const onSaveCapacity = async (values: NgoCapacityFormValues) => {
    try {
      await ngoService.updateCapacity(myNgo?.id || 'ngo-1', values);
      showToast({ variant: 'success', title: 'Hub capacity & pickup window updated' });
      await reloadNgos();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Capacity update failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const remainingCapacity = Math.max(
    0,
    (myNgo?.dailyCapacityKg ?? 350) - (myNgo?.currentLoadKg ?? 145)
  );

  return (
    <DashboardLayout
      title="NGO Partner Hub"
      subtitle={myNgo?.name || user?.organizationName || 'Community Food Hub'}
      actions={
        <Link to="/matching">
          <Button size="sm" leftIcon={<MapPin className="h-4 w-4" />}>
            Open Matching Map
          </Button>
        </Link>
      }
    >
      {loadingDonations ? (
        <LoadingState message="Loading available food listings and claims..." />
      ) : donationsError ? (
        <ErrorState message={donationsError} onRetry={reloadDonations} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Available Listings"
              value={availableDonations.length}
              sublabel="Ready for matching in city"
              icon={<Package className="h-5 w-5" />}
            />
            <StatCard
              label="Remaining Hub Capacity"
              value={`${remainingCapacity} kg`}
              sublabel={`of ${myNgo?.dailyCapacityKg ?? 350} kg daily limit`}
              icon={<Scale className="h-5 w-5" />}
              accent="emerald"
            />
            <StatCard
              label="Active Claims"
              value={(claims ?? []).filter((c) => c.status !== 'completed').length}
              sublabel="Confirmed pickups in queue"
              icon={<Truck className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              label="Completed Distributions"
              value={(distributions ?? []).length}
              sublabel="Logged beneficiary distributions"
              icon={<CheckCircle2 className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Main Tabbed Operational Area */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-[#E7E2D2] bg-white p-1">
                  {(['available', 'claims', 'history'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                        activeTab === tab
                          ? 'bg-[#14532D] text-white'
                          : 'text-[#52525B] hover:text-[#18181B]'
                      }`}
                    >
                      {tab === 'available'
                        ? 'Available Opportunities'
                        : tab === 'claims'
                          ? 'Claim Requests & Pickups'
                          : 'Distribution History'}
                    </button>
                  ))}
                </div>

                {activeTab === 'available' && (
                  <select
                    aria-label="Filter by food category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium"
                  >
                    <option value="all">All Categories</option>
                    <option value="cooked_meals">Cooked Meals</option>
                    <option value="bakery_pastry">Bakery & Pastry</option>
                    <option value="fresh_produce">Fresh Produce</option>
                    <option value="dairy_chilled">Dairy & Chilled</option>
                  </select>
                )}
              </div>

              {activeTab === 'available' && (
                <div className="space-y-3">
                  {availableDonations.length === 0 ? (
                    <EmptyState
                      title="No open donations right now"
                      description="Check back shortly or adjust your food category filter."
                    />
                  ) : (
                    availableDonations.map((don) => {
                      const deadline = formatRelativeDeadline(don.expiryDeadline);
                      const blocked =
                        don.safetyStatus === 'expired' || don.safetyStatus === 'flagged_unsafe';
                      return (
                        <Card key={don.id} hoverable>
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  to={`/donations/${don.id}`}
                                  className="text-base font-semibold text-[#18181B] hover:text-[#14532D]"
                                >
                                  {don.foodName}
                                </Link>
                                <SafetyStatusBadge status={don.safetyStatus} />
                              </div>
                              <p className="mt-1 text-xs text-[#52525B]">
                                {don.donorOrganization} · {don.pickupAddress} ·{' '}
                                {formatCategory(don.category)}
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#18181B]">
                                <span>
                                  <strong>{don.quantityKg} kg</strong> ({don.servings} servings)
                                </span>
                                <span className="text-[#71717A]">•</span>
                                <span className={deadline.isUrgent ? 'font-medium text-amber-700' : ''}>
                                  {deadline.label}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Link to={`/matching?donationId=${don.id}`}>
                                <Button variant="outline" size="sm">
                                  Check Fit
                                </Button>
                              </Link>
                              <Button
                                size="sm"
                                disabled={blocked}
                                isLoading={claimingId === don.id}
                                onClick={() => void handleClaim(don.id)}
                              >
                                {blocked ? 'Blocked' : 'Claim Batch'}
                              </Button>
                            </div>
                          </div>
                        </Card>
                      );
                    })
                  )}
                </div>
              )}

              {activeTab === 'claims' && (
                <Card>
                  <CardHeader
                    title="Claim Requests & Pickup Status"
                    description="Confirmed batches routed to your facility"
                  />
                  {(claims ?? []).length === 0 ? (
                    <EmptyState
                      title="No claims yet"
                      description="Claim an available donation to start tracking pickups."
                    />
                  ) : (
                    <div className="space-y-3">
                      {(claims ?? []).map((c) => (
                        <div
                          key={c.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E2D2] p-3.5"
                        >
                          <div>
                            <Link
                              to={`/donations/${c.donationId}`}
                              className="text-sm font-semibold text-[#18181B] hover:text-[#14532D]"
                            >
                              {c.foodName}
                            </Link>
                            <p className="text-xs text-[#52525B]">
                              From {c.donorName} · {c.quantityKg} kg ({c.servings} servings) ·{' '}
                              {c.pickupWindow}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <DonationStatusBadge status={c.donationStatus} />
                            <Badge tone={c.status === 'confirmed' ? 'forest' : 'emerald'}>
                              {c.status}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              )}

              {activeTab === 'history' && (
                <Card>
                  <CardHeader
                    title="Community Distribution History"
                    description="Completed meal disbursements logged by your team"
                  />
                  <div className="space-y-3">
                    {(distributions ?? []).map((dist) => (
                      <div
                        key={dist.id}
                        className="rounded-xl border border-[#E7E2D2] bg-[#FAF9F4] p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#18181B]">{dist.foodName}</p>
                          <Badge tone="emerald">{dist.servingsDistributed} servings served</Badge>
                        </div>
                        <p className="mt-1 text-xs text-[#52525B]">
                          {dist.beneficiaryGroup} · {dist.quantityKg} kg ·{' '}
                          {formatDateTime(dist.distributedAt)}
                        </p>
                        <p className="mt-1.5 text-xs text-[#71717A]">{dist.notes}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>

            {/* Capacity Management Sidebar */}
            <Card className="h-fit">
              <CardHeader
                title="Capacity Management"
                description="Keep storage and pickup hours accurate for smart matching"
              />
              <form onSubmit={handleSubmit(onSaveCapacity)} className="space-y-4">
                <Input
                  label="Daily Storage Capacity (kg)"
                  type="number"
                  error={errors.dailyCapacityKg?.message}
                  {...register('dailyCapacityKg')}
                />
                <Input
                  label="Current Occupied Load (kg)"
                  type="number"
                  error={errors.currentLoadKg?.message}
                  {...register('currentLoadKg')}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Pickup Open"
                    type="time"
                    error={errors.pickupWindowStart?.message}
                    {...register('pickupWindowStart')}
                  />
                  <Input
                    label="Pickup Close"
                    type="time"
                    error={errors.pickupWindowEnd?.message}
                    {...register('pickupWindowEnd')}
                  />
                </div>
                <Button type="submit" className="w-full" isLoading={isSubmitting}>
                  Save Capacity Settings
                </Button>
              </form>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
