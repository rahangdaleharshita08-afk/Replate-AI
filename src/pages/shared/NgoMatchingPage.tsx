import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, MapPin, ShieldAlert, Sparkles } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  InteractiveMap,
  LoadingState,
  SafetyStatusBadge,
} from '@/components/ui';
import { useAuth, useAsyncResource, useToast } from '@/hooks';
import { donationService } from '@/services/donationService';
import { ngoService } from '@/services/ngoService';
import { NgoMatchRecommendation } from '@/types';
import { formatCategory } from '@/utils/formatters';

export const NgoMatchingPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedNgoId, setSelectedNgoId] = useState<string | null>(null);
  const [matches, setMatches] = useState<NgoMatchRecommendation[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [claimingNgoId, setClaimingNgoId] = useState<string | null>(null);

  const {
    data: donations,
    isLoading: loadingDonations,
    error,
    reload,
  } = useAsyncResource(() => donationService.getDonations(), []);

  const activeDonations = (donations ?? []).filter((d) => d.status !== 'cancelled');
  const selectedDonationId = searchParams.get('donationId') || activeDonations[0]?.id || '';
  const selectedDonation = activeDonations.find((d) => d.id === selectedDonationId) ?? activeDonations[0];

  useEffect(() => {
    if (!selectedDonation?.id) return;
    let cancelled = false;
    const fetchMatches = async () => {
      setLoadingMatches(true);
      try {
        const res = await ngoService.getMatchesForDonation(selectedDonation.id);
        if (!cancelled) {
          setMatches(res);
          setSelectedNgoId(res[0]?.ngo.id ?? null);
        }
      } catch (err) {
        if (!cancelled) {
          showToast({
            variant: 'error',
            title: 'Matching failed',
            description: err instanceof Error ? err.message : undefined,
          });
        }
      } finally {
        if (!cancelled) setLoadingMatches(false);
      }
    };
    void fetchMatches();
    return () => {
      cancelled = true;
    };
  }, [selectedDonation?.id, showToast]);

  const handleConfirmClaim = async (ngoId: string) => {
    if (!selectedDonation) return;
    setClaimingNgoId(ngoId);
    try {
      await ngoService.claimDonation(selectedDonation.id, ngoId);
      showToast({
        variant: 'success',
        title: 'Claim confirmed',
        description: 'Status updated from Estimated Match to Confirmed Claim.',
      });
      await reload();
      const updated = await ngoService.getMatchesForDonation(selectedDonation.id);
      setMatches(updated);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Cannot claim donation',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setClaimingNgoId(null);
    }
  };

  return (
    <DashboardLayout
      title="NGO Proximity & Capacity Matching"
      subtitle="Ranked recommendations based on distance, remaining capacity, food category, and expiry compatibility."
    >
      {loadingDonations ? (
        <LoadingState message="Loading active donations and NGO network..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !selectedDonation ? (
        <ErrorState message="No donations available for matching." />
      ) : (
        <div className="space-y-6">
          {/* Donation Selector */}
          <Card padding="sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="match-donation-select" className="text-xs font-semibold text-[#52525B]">
                  Select Donation Batch:
                </label>
                <select
                  id="match-donation-select"
                  value={selectedDonation.id}
                  onChange={(e) => setSearchParams({ donationId: e.target.value })}
                  className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#18181B]"
                >
                  {activeDonations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.foodName} ({d.quantityKg} kg · {d.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Badge tone="neutral">{formatCategory(selectedDonation.category)}</Badge>
                <SafetyStatusBadge status={selectedDonation.safetyStatus} />
              </div>
            </div>
          </Card>

          {/* Notice distinguishing Estimated Match vs Confirmed Claim */}
          <div className="flex items-start gap-3 rounded-2xl border border-[#C5DAC0] bg-[#F4F8F2] p-3.5 text-xs text-[#14532D]">
            <Sparkles className="h-4 w-4 shrink-0 mt-0.5" />
            <p>
              <strong>Transparency Rule:</strong> Ranked scores below represent{' '}
              <em>Estimated Recommendations</em> calculated from distance, category fit, and open
              capacity. Capacity is only reserved once a <em>Confirmed Claim</em> is submitted by an
              authorized NGO or admin.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Map */}
            <div className="lg:col-span-7 space-y-4">
              <InteractiveMap
                donation={selectedDonation}
                matches={matches}
                selectedNgoId={selectedNgoId}
                onSelectNgo={setSelectedNgoId}
              />

              {/* Selected NGO Detail Card */}
              {selectedNgoId &&
                (() => {
                  const chosen = matches.find((m) => m.ngo.id === selectedNgoId);
                  if (!chosen) return null;
                  return (
                    <Card>
                      <CardHeader
                        title={chosen.ngo.name}
                        description={`${chosen.ngo.address} · Pickup ${chosen.ngo.pickupWindowStart}–${chosen.ngo.pickupWindowEnd}`}
                        action={
                          <Badge
                            tone={
                              chosen.matchStatus === 'confirmed_claim' ? 'emerald' : 'amber'
                            }
                          >
                            {chosen.matchStatus === 'confirmed_claim'
                              ? 'Confirmed Claim'
                              : `Estimated Match (${chosen.estimatedMatchScore}%)`}
                          </Badge>
                        }
                      />
                      <div className="grid gap-3 sm:grid-cols-3 text-xs">
                        <div className="rounded-xl bg-[#FAF9F4] p-3">
                          <span className="text-[#71717A]">Distance</span>
                          <p className="mt-0.5 text-sm font-semibold text-[#18181B]">
                            {chosen.distanceKm} km
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#FAF9F4] p-3">
                          <span className="text-[#71717A]">Open Capacity</span>
                          <p className="mt-0.5 text-sm font-semibold text-[#18181B]">
                            {chosen.availableCapacityKg} kg free
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#FAF9F4] p-3">
                          <span className="text-[#71717A]">Refrigerated Van</span>
                          <p className="mt-0.5 text-sm font-semibold text-[#18181B]">
                            {chosen.ngo.hasRefrigeratedTransport ? 'Available' : 'Ambient Only'}
                          </p>
                        </div>
                      </div>
                      <ul className="mt-3 space-y-1 text-xs text-[#52525B]">
                        {chosen.rationale.map((r) => (
                          <li key={r} className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </Card>
                  );
                })()}
            </div>

            {/* Ranked List */}
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#18181B]">
                Ranked NGO Recommendations ({matches.length})
              </h2>
              {loadingMatches ? (
                <LoadingState message="Calculating compatibility..." />
              ) : (
                matches.map((m, idx) => {
                  const isSelected = m.ngo.id === selectedNgoId;
                  const unsafe =
                    selectedDonation.safetyStatus === 'expired' ||
                    selectedDonation.safetyStatus === 'flagged_unsafe';
                  const canClaim =
                    (user?.role === 'ngo' || user?.role === 'admin') &&
                    selectedDonation.status === 'listed' &&
                    !unsafe &&
                    m.matchStatus !== 'confirmed_claim';

                  return (
                    <Card
                      key={m.ngo.id}
                      onClick={() => setSelectedNgoId(m.ngo.id)}
                      className={`cursor-pointer transition-all ${
                        isSelected ? 'border-[#14532D] ring-1 ring-[#14532D]' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#14532D]">#{idx + 1}</span>
                            <h3 className="text-sm font-semibold text-[#18181B]">{m.ngo.name}</h3>
                          </div>
                          <p className="mt-1 flex items-center gap-2 text-xs text-[#52525B]">
                            <MapPin className="h-3.5 w-3.5" /> {m.distanceKm} km ·{' '}
                            {m.availableCapacityKg} kg capacity open
                          </p>
                          <p className="mt-1 flex items-center gap-2 text-xs text-[#71717A]">
                            <Clock className="h-3.5 w-3.5" /> Pickup {m.ngo.pickupWindowStart}–
                            {m.ngo.pickupWindowEnd}
                          </p>
                        </div>

                        <div className="text-right">
                          {m.matchStatus === 'confirmed_claim' ? (
                            <Badge tone="emerald">Confirmed Claim</Badge>
                          ) : (
                            <Badge tone="amber">Est. {m.estimatedMatchScore}%</Badge>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F0E6] pt-3">
                        <div className="flex gap-1.5 text-[11px]">
                          <Badge tone={m.categoryCompatible ? 'forest' : 'neutral'}>
                            {m.categoryCompatible ? 'Category Fit' : 'Category Mismatch'}
                          </Badge>
                          <Badge tone={m.deadlineCompatible ? 'emerald' : 'red'}>
                            {m.deadlineCompatible ? 'Deadline OK' : 'Expired'}
                          </Badge>
                        </div>

                        {canClaim && (
                          <Button
                            size="sm"
                            isLoading={claimingNgoId === m.ngo.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleConfirmClaim(m.ngo.id);
                            }}
                          >
                            Confirm Claim
                          </Button>
                        )}
                        {unsafe && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600">
                            <ShieldAlert className="h-3.5 w-3.5" /> Safety Blocked
                          </span>
                        )}
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
