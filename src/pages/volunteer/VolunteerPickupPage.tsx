import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, Navigation, ShieldCheck, Upload } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  Input,
  LoadingState,
  Textarea,
} from '@/components/ui';
import { useAsyncResource, useToast } from '@/hooks';
import { volunteerService } from '@/services/volunteerService';
import { formatDateTime } from '@/utils/formatters';

export const VolunteerPickupPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [collectionNotes, setCollectionNotes] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [recipientSignOff, setRecipientSignOff] = useState('');
  const [proofPreview, setProofPreview] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  const {
    data: task,
    isLoading,
    error,
    reload,
  } = useAsyncResource(() => volunteerService.getTaskById(id || 'tsk-301'), [id]);

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setProofPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const advanceStatus = async (
    nextStatus: 'en_route_to_donor' | 'collected' | 'delivered'
  ) => {
    if (!task) return;
    if (nextStatus === 'delivered' && !recipientSignOff.trim()) {
      showToast({
        variant: 'warning',
        title: 'Recipient name required',
        description: 'Enter the NGO receiver name before confirming delivery.',
      });
      return;
    }

    setSubmitting(true);
    try {
      await volunteerService.updateTaskStatus(task.id, nextStatus, {
        collectionNotes: collectionNotes || task.collectionNotes,
        deliveryNotes: deliveryNotes || task.deliveryNotes,
        recipientSignOff: recipientSignOff || task.recipientSignOff,
        proofImageUrl: proofPreview || task.proofImageUrl,
      });
      showToast({
        variant: 'success',
        title:
          nextStatus === 'collected'
            ? 'Collection confirmed'
            : nextStatus === 'delivered'
              ? 'Delivery confirmed with proof'
              : 'Status updated to En Route',
      });
      await reload();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Update failed',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Pickup & Delivery Execution"
      subtitle={task ? `${task.foodName} (${task.quantityKg} kg)` : undefined}
      actions={
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
          onClick={() => navigate('/volunteer')}
        >
          All Pickups
        </Button>
      }
    >
      {isLoading ? (
        <LoadingState message="Loading pickup instructions..." />
      ) : error || !task ? (
        <ErrorState message={error || 'Pickup task not found.'} onRetry={reload} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader
                title="Route & Handling Details"
                action={<Badge tone="forest">{task.status.replace(/_/g, ' ')}</Badge>}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#E7E2D2] bg-[#FAF9F4] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
                    1. Pickup Origin
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-[#18181B]">{task.donorName}</p>
                  <p className="mt-0.5 text-xs text-[#52525B]">{task.donorAddress}</p>
                  <p className="mt-1 text-xs text-[#71717A]">Contact: {task.donorPhone}</p>
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(task.donorAddress)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline"
                  >
                    <Navigation className="h-3.5 w-3.5" /> Open Pickup Directions
                  </a>
                </div>

                <div className="rounded-xl border border-[#E7E2D2] bg-[#FAF9F4] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    2. NGO Drop-Off
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-[#18181B]">{task.ngoName}</p>
                  <p className="mt-0.5 text-xs text-[#52525B]">{task.ngoAddress}</p>
                  <p className="mt-1 text-xs text-[#71717A]">Contact: {task.ngoPhone}</p>
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(task.ngoAddress)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5" /> Open Drop-off Directions ({task.distanceKm} km)
                  </a>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE8D8] bg-[#F4F8F2] p-3.5 text-xs text-[#14532D]">
                <span>
                  <strong>Storage Rule:</strong> {task.storageCondition} ({task.requiredTempRangeC})
                  · Expiry {formatDateTime(task.expiryDeadline)}
                </span>
                <Link to={`/safety/${task.donationId}`} className="font-semibold underline">
                  View Safety Record
                </Link>
              </div>
            </Card>

            {/* Step-by-step Confirmation Card */}
            <Card>
              <CardHeader
                title="Collection & Delivery Confirmation"
                description="Record handoff notes and proof of delivery"
              />
              <div className="space-y-5">
                {task.status === 'assigned' && (
                  <Button
                    variant="secondary"
                    isLoading={submitting}
                    onClick={() => void advanceStatus('en_route_to_donor')}
                  >
                    Mark En Route to Donor
                  </Button>
                )}

                {(task.status === 'assigned' || task.status === 'en_route_to_donor') && (
                  <div className="space-y-3 rounded-xl border border-[#E7E2D2] p-4">
                    <Textarea
                      label="Collection Check Notes (Seals, Container Temp)"
                      rows={2}
                      placeholder="e.g., 6 sealed hotel pans, probe verified at 63°C"
                      value={collectionNotes}
                      onChange={(e) => setCollectionNotes(e.target.value)}
                    />
                    <Button isLoading={submitting} onClick={() => void advanceStatus('collected')}>
                      Confirm Collection from Donor
                    </Button>
                  </div>
                )}

                {task.status === 'collected' && (
                  <div className="space-y-4 rounded-xl border border-[#C5DAC0] bg-[#F4F8F2]/60 p-4">
                    <Input
                      label="NGO Recipient Name / Sign-Off"
                      required
                      placeholder="e.g., Maya Lin (Hub Coordinator)"
                      value={recipientSignOff}
                      onChange={(e) => setRecipientSignOff(e.target.value)}
                    />
                    <Textarea
                      label="Delivery Notes"
                      rows={2}
                      placeholder="Delivered to cold room / kitchen dock..."
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                    />
                    <div>
                      <label
                        htmlFor="delivery-proof"
                        className="block text-sm font-medium text-[#18181B]"
                      >
                        Upload Delivery Proof Photo
                      </label>
                      <div className="mt-2 flex items-center gap-3">
                        <label
                          htmlFor="delivery-proof"
                          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#C5DAC0] bg-white px-3.5 py-2 text-xs font-medium text-[#14532D]"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          Choose Photo
                          <input
                            id="delivery-proof"
                            type="file"
                            accept="image/*"
                            onChange={handleProofUpload}
                            className="sr-only"
                          />
                        </label>
                        {proofPreview && (
                          <img
                            src={proofPreview}
                            alt="Delivery proof preview"
                            className="h-14 w-20 rounded-lg border object-cover"
                          />
                        )}
                      </div>
                    </div>
                    <Button
                      isLoading={submitting}
                      leftIcon={<CheckCircle2 className="h-4 w-4" />}
                      onClick={() => void advanceStatus('delivered')}
                    >
                      Confirm Delivery Complete
                    </Button>
                  </div>
                )}

                {task.status === 'delivered' && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                    <p className="font-semibold">Delivery Confirmed</p>
                    <p className="mt-1 text-xs">
                      Signed off by {task.recipientSignOff} · Completed{' '}
                      {task.deliveredAt ? formatDateTime(task.deliveredAt) : ''}
                    </p>
                  </div>
                )}
              </div>
            </Card>
          </div>

          <Card className="h-fit">
            <CardHeader title="Pre-Dispatch Safety Checklist" />
            <ul className="space-y-2.5 text-xs text-[#52525B]">
              <li className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#14532D]" />
                Confirm containers are sealed and labelled with allergens.
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#14532D]" />
                Use insulated thermal bags or refrigerated cargo bay.
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#14532D]" />
                Never transport food past its use-by deadline.
              </li>
            </ul>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
};
