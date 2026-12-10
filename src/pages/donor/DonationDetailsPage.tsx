import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, ShieldCheck, Thermometer, Clock, AlertTriangle } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DonationStatusBadge,
  ErrorState,
  LoadingState,
  SafetyStatusBadge,
} from '@/components/ui';
import { useAuth, useAsyncResource, useToast } from '@/hooks';
import { donationService } from '@/services/donationService';
import { ngoService } from '@/services/ngoService';
import { formatCategory, formatDateTime, formatRelativeDeadline, formatStorage } from '@/utils/formatters';

export const DonationDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const {
    data: donation,
    isLoading,
    error,
    reload,
  } = useAsyncResource(() => donationService.getDonationById(id || 'don-101'), [id]);

  const handleClaim = async () => {
    if (!donation) return;
    setBusy(true);
    try {
      await ngoService.claimDonation(donation.id, 'ngo-1');
      showToast({
        variant: 'success',
        title: 'Donation claimed',
        description: 'Pickup task created and dispatched to rescue fleet.',
      });
      await reload();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Unable to claim donation',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!donation) return;
    setBusy(true);
    try {
      await donationService.cancelDonation(donation.id);
      showToast({ variant: 'info', title: 'Donation cancelled' });
      await reload();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Cancel failed',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title={donation ? donation.foodName : 'Donation Details'}
      subtitle={donation ? `Batch ID: ${donation.id} · ${donation.donorOrganization}` : undefined}
      actions={
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
          onClick={() => navigate(-1)}
        >
          Back
        </Button>
      }
    >
      {isLoading ? (
        <LoadingState message="Loading donation batch details..." />
      ) : error || !donation ? (
        <ErrorState message={error || 'Donation not found.'} onRetry={reload} />
      ) : (
        <div className="space-y-6">
          {(donation.safetyStatus === 'expired' || donation.safetyStatus === 'flagged_unsafe') && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
              <div>
                <p className="font-semibold">Redistribution Blocked by Food Safety Gate</p>
                <p className="mt-0.5 text-xs text-red-700">
                  This batch is marked {donation.safetyStatus.replace('_', ' ')} and cannot be
                  claimed by NGOs until cleared or replaced.
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2" padding="lg">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E2D2] pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <DonationStatusBadge status={donation.status} />
                  <SafetyStatusBadge status={donation.safetyStatus} />
                  <Badge tone="neutral">{formatCategory(donation.category)}</Badge>
                </div>
                <span className="text-xs text-[#71717A]">
                  Updated {formatDateTime(donation.updatedAt)}
                </span>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-[#71717A]">Quantity & Yield</p>
                  <p className="mt-1 text-lg font-semibold text-[#18181B]">
                    {donation.quantityKg} kg ({donation.servings} servings)
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#71717A]">Storage & Measured Temp</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[#18181B]">
                    <Thermometer className="h-4 w-4 text-[#14532D]" />
                    {formatStorage(donation.storageCondition)} · {donation.storageTempC}°C
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#71717A]">Prepared At</p>
                  <p className="mt-1 text-sm text-[#18181B]">
                    {formatDateTime(donation.preparedAt)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#71717A]">Expiry / Use-By Deadline</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-[#18181B]">
                    <Clock className="h-4 w-4 text-[#14532D]" />
                    {formatDateTime(donation.expiryDeadline)} (
                    {formatRelativeDeadline(donation.expiryDeadline).label})
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-[#71717A]">Pickup Location</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-[#18181B]">
                    <MapPin className="h-4 w-4 text-[#14532D]" />
                    {donation.pickupAddress}, {donation.city}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-[#71717A]">Declared Allergens</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {donation.allergens.length > 0 ? (
                      donation.allergens.map((alg) => (
                        <Badge key={alg} tone="amber">
                          {alg}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-sm text-[#52525B]">None declared</span>
                    )}
                  </div>
                </div>
                {donation.notes && (
                  <div className="sm:col-span-2 rounded-xl bg-[#FAF9F4] p-3.5 text-sm text-[#52525B]">
                    <p className="text-xs font-semibold text-[#18181B] mb-1">Donor Notes</p>
                    {donation.notes}
                  </div>
                )}
              </div>

              {donation.imageUrl && (
                <div className="mt-5">
                  <img
                    src={donation.imageUrl}
                    alt={donation.foodName}
                    className="max-h-56 rounded-xl border border-[#E7E2D2] object-cover"
                  />
                </div>
              )}
            </Card>

            {/* Right Action & Chain Column */}
            <div className="space-y-4">
              <Card>
                <CardHeader title="Workflow Actions" />
                <div className="space-y-2.5">
                  {user?.role === 'ngo' &&
                    donation.status === 'listed' &&
                    donation.safetyStatus !== 'expired' &&
                    donation.safetyStatus !== 'flagged_unsafe' && (
                      <Button className="w-full" onClick={handleClaim} isLoading={busy}>
                        Claim Donation for Hub
                      </Button>
                    )}
                  {user?.role !== 'volunteer' && (
                    <Link to={`/matching?donationId=${donation.id}`} className="block">
                      <Button variant="secondary" className="w-full">
                        View NGO Matching Map
                      </Button>
                    </Link>
                  )}
                  <Link to={`/safety/${donation.id}`} className="block">
                    <Button
                      variant="outline"
                      className="w-full"
                      leftIcon={<ShieldCheck className="h-4 w-4" />}
                    >
                      Food Safety Verification
                    </Button>
                  </Link>
                  {user?.role === 'donor' && donation.status === 'listed' && (
                    <Button
                      variant="danger"
                      className="w-full"
                      onClick={handleCancel}
                      isLoading={busy}
                    >
                      Cancel Listing
                    </Button>
                  )}
                </div>
              </Card>

              <Card>
                <CardHeader title="Chain of Custody" />
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#71717A]">Donor</dt>
                    <dd className="font-medium text-[#18181B]">{donation.donorOrganization}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#71717A]">Matched NGO</dt>
                    <dd className="font-medium text-[#18181B]">
                      {donation.matchedNgoName || 'Not yet claimed'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#71717A]">Assigned Volunteer</dt>
                    <dd className="font-medium text-[#18181B]">
                      {donation.assignedVolunteerName || 'Pending assignment'}
                    </dd>
                  </div>
                </dl>
              </Card>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
