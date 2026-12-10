import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, CheckSquare, ShieldAlert, ShieldCheck, Thermometer } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  Input,
  LoadingState,
  SafetyStatusBadge,
  Textarea,
} from '@/components/ui';
import { useAuth, useAsyncResource, useToast } from '@/hooks';
import { safetyService } from '@/services/platformServices';
import { FoodSafetyRecord, SafetyStatus } from '@/types';
import { assessStorageTemperature, isDonationExpired } from '@/utils/foodSafetyUtils';
import { formatDateTime, formatRelativeDeadline, formatStorage } from '@/utils/formatters';

export const FoodSafetyPage: React.FC = () => {
  const { donationId } = useParams<{ donationId?: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const {
    data: records,
    isLoading,
    error,
    reload,
  } = useAsyncResource(() => safetyService.getRecords(), []);

  const [selectedId, setSelectedId] = useState<string>(donationId || '');
  const [recordedTempC, setRecordedTempC] = useState<number>(4);
  const [inspectorNotes, setInspectorNotes] = useState<string>('');
  const [checklist, setChecklist] = useState<FoodSafetyRecord['checklist']>([]);
  const [saving, setSaving] = useState(false);

  const activeRecord =
    (records ?? []).find((r) => r.donationId === selectedId) ?? (records ?? [])[0];

  useEffect(() => {
    if (donationId) setSelectedId(donationId);
  }, [donationId]);

  useEffect(() => {
    if (!activeRecord) return;
    setRecordedTempC(activeRecord.recordedTempC);
    setInspectorNotes(activeRecord.inspectorNotes);
    setChecklist(activeRecord.checklist);
  }, [activeRecord]);

  const toggleChecklistItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, passed: !item.passed } : item))
    );
  };

  const expired = activeRecord ? isDonationExpired(activeRecord.expiryDeadline) : false;
  const tempCheck = activeRecord
    ? assessStorageTemperature(activeRecord.storageCondition, recordedTempC)
    : null;
  const allChecksPassed = checklist.length > 0 && checklist.every((c) => c.passed);

  const handleVerify = async (targetStatus: SafetyStatus) => {
    if (!activeRecord || !user) return;
    if (targetStatus === 'verified_safe' && (expired || !tempCheck?.withinRange || !allChecksPassed)) {
      showToast({
        variant: 'error',
        title: 'Safety clearance blocked',
        description:
          'All checklist items must pass, temperature must be within safe range, and food must not be expired.',
      });
      return;
    }

    setSaving(true);
    try {
      await safetyService.verifyDonationSafety(activeRecord.donationId, {
        checklist,
        recordedTempC,
        inspectorNotes,
        status: targetStatus,
        verifierName: user.name,
      });
      showToast({
        variant: targetStatus === 'verified_safe' ? 'success' : 'warning',
        title:
          targetStatus === 'verified_safe'
            ? 'Food batch verified safe for redistribution'
            : 'Batch flagged unsafe and blocked',
      });
      await reload();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Verification update failed',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Food Safety Verification"
      subtitle="Mandatory human inspection, temperature checks, allergen verification, and expiry gating."
    >
      {isLoading ? (
        <LoadingState message="Loading safety inspection records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !activeRecord ? (
        <ErrorState message="No food safety records found." />
      ) : (
        <div className="space-y-6">
          {/* Mandatory AI Boundary Banner */}
          <div className="flex items-start gap-3 rounded-2xl border border-[#C5DAC0] bg-[#F4F8F2] p-4 text-xs text-[#14532D]">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#14532D]" />
            <div>
              <p className="font-semibold">Human Verification Governance Policy</p>
              <p className="mt-0.5">{activeRecord.aiDisclaimer}</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Batch Selector Sidebar */}
            <Card className="lg:col-span-4 h-fit">
              <CardHeader title="Inspection Queue" description="Select a batch to verify" />
              <div className="space-y-2">
                {(records ?? []).map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setSelectedId(rec.donationId)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      rec.donationId === activeRecord.donationId
                        ? 'border-[#14532D] bg-[#F4F8F2]'
                        : 'border-[#E7E2D2] bg-white hover:bg-[#FAF9F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#18181B] truncate">
                        {rec.foodName}
                      </span>
                      <SafetyStatusBadge status={rec.status} />
                    </div>
                    <p className="mt-1 text-xs text-[#52525B]">
                      {rec.category} · {rec.recordedTempC}°C
                    </p>
                  </button>
                ))}
              </div>
            </Card>

            {/* Inspection Details */}
            <Card className="lg:col-span-8" padding="lg">
              <CardHeader
                title={activeRecord.foodName}
                description={`Batch ${activeRecord.donationId} · ${activeRecord.category}`}
                action={<SafetyStatusBadge status={activeRecord.status} />}
              />

              {(expired || (tempCheck && !tempCheck.withinRange)) && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900"
                >
                  <ShieldAlert className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                  <div>
                    <p className="font-semibold">Critical Safety Warning — Do Not Redistribute</p>
                    {expired && (
                      <p className="mt-0.5 text-xs">
                        Use-by deadline has passed ({formatDateTime(activeRecord.expiryDeadline)}).
                        Expired food is strictly blocked from claiming.
                      </p>
                    )}
                    {tempCheck?.warningMessage && (
                      <p className="mt-0.5 text-xs">{tempCheck.warningMessage}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3 rounded-xl bg-[#FAF9F4] p-4 text-xs">
                <div>
                  <span className="text-[#71717A]">Prepared At</span>
                  <p className="mt-1 font-medium text-[#18181B]">
                    {formatDateTime(activeRecord.preparedAt)}
                  </p>
                </div>
                <div>
                  <span className="text-[#71717A]">Expiry Deadline</span>
                  <p className="mt-1 font-medium text-[#18181B]">
                    {formatRelativeDeadline(activeRecord.expiryDeadline).label}
                  </p>
                </div>
                <div>
                  <span className="text-[#71717A]">Storage Requirement</span>
                  <p className="mt-1 font-medium text-[#18181B]">
                    {formatStorage(activeRecord.storageCondition)}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <span className="text-xs font-semibold text-[#52525B]">Declared Allergens:</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {activeRecord.allergens.length > 0 ? (
                    activeRecord.allergens.map((alg) => (
                      <Badge key={alg} tone="amber">
                        {alg}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-[#71717A]">No allergens declared</span>
                  )}
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <Input
                  label="Measured Probe Temperature (°C)"
                  type="number"
                  step="0.5"
                  value={recordedTempC}
                  onChange={(e) => setRecordedTempC(Number(e.target.value))}
                  hint={`Safe range: ${tempCheck?.recommendedRangeLabel}`}
                />
                <div className="flex items-end pb-1">
                  <div
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium w-full ${
                      tempCheck?.withinRange
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-red-200 bg-red-50 text-red-700'
                    }`}
                  >
                    <Thermometer className="h-4 w-4 shrink-0" />
                    {tempCheck?.withinRange
                      ? 'Temperature within safe threshold'
                      : 'Temperature excursion detected'}
                  </div>
                </div>
              </div>

              {/* Safety Checklist */}
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-[#18181B] mb-3">
                  Mandatory Safety Checklist
                </h3>
                <div className="space-y-2.5">
                  {checklist.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-start gap-3 rounded-xl border border-[#E7E2D2] p-3 cursor-pointer hover:bg-[#FAF9F4]"
                    >
                      <input
                        type="checkbox"
                        checked={item.passed}
                        onChange={() => toggleChecklistItem(item.id)}
                        className="mt-1 h-4 w-4 rounded border-gray-300 text-[#14532D]"
                      />
                      <div>
                        <p className="text-sm font-medium text-[#18181B]">{item.label}</p>
                        <p className="text-xs text-[#52525B]">{item.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <Textarea
                  label="Inspector / Handler Notes"
                  rows={2}
                  value={inspectorNotes}
                  onChange={(e) => setInspectorNotes(e.target.value)}
                />
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E2D2] pt-5">
                <span className="text-xs text-[#71717A]">
                  {activeRecord.verifiedBy
                    ? `Last reviewed by ${activeRecord.verifiedBy}`
                    : 'Not yet signed off'}
                </span>
                <div className="flex gap-2.5">
                  <Button
                    variant="danger"
                    isLoading={saving}
                    leftIcon={<AlertTriangle className="h-4 w-4" />}
                    onClick={() => void handleVerify('flagged_unsafe')}
                  >
                    Flag Unsafe / Block
                  </Button>
                  <Button
                    isLoading={saving}
                    disabled={expired}
                    leftIcon={<CheckSquare className="h-4 w-4" />}
                    onClick={() => void handleVerify('verified_safe')}
                  >
                    Verify Safe
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
