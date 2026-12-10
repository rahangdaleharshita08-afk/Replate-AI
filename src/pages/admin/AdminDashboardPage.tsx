import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, FileText, ShieldCheck, Users } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DonationStatusBadge,
  ErrorState,
  LoadingState,
  Modal,
  SafetyStatusBadge,
  StatCard,
  Textarea,
  VerificationBadge,
} from '@/components/ui';
import { useAsyncResource, useToast } from '@/hooks';
import { adminService } from '@/services/platformServices';
import { donationService } from '@/services/donationService';
import { AdminComplaint } from '@/types';
import { ROLE_LABELS, formatDateTime } from '@/utils/formatters';

export const AdminDashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'verifications' | 'users' | 'donations' | 'complaints' | 'audit'>(
    'verifications'
  );
  const [userSearch, setUserSearch] = useState('');
  const [resolvingComplaint, setResolvingComplaint] = useState<AdminComplaint | null>(null);
  const [resolutionText, setResolutionText] = useState('');

  const {
    data: overview,
    isLoading,
    error,
    reload,
  } = useAsyncResource(() => adminService.getOverview(), []);

  const { data: donations, reload: reloadDonations } = useAsyncResource(
    () => donationService.getDonations(),
    []
  );

  const pendingUsers = useMemo(
    () => (overview?.users ?? []).filter((u) => u.verificationStatus === 'pending'),
    [overview?.users]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return (overview?.users ?? []).filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.organizationName ?? '').toLowerCase().includes(q)
    );
  }, [overview?.users, userSearch]);

  const handleVerify = async (userId: string, status: 'verified' | 'rejected') => {
    try {
      await adminService.updateVerification(userId, status);
      showToast({
        variant: status === 'verified' ? 'success' : 'info',
        title: `Account ${status}`,
      });
      await reload();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Verification update failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleToggleActive = async (userId: string) => {
    try {
      const updated = await adminService.toggleUserActive(userId);
      showToast({
        variant: 'info',
        title: updated.isActive ? 'User reactivated' : 'User suspended',
      });
      await reload();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleResolveComplaint = async () => {
    if (!resolvingComplaint || !resolutionText.trim()) return;
    try {
      await adminService.resolveComplaint(resolvingComplaint.id, resolutionText);
      showToast({ variant: 'success', title: 'Complaint marked resolved' });
      setResolvingComplaint(null);
      setResolutionText('');
      await reload();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Could not resolve complaint',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const openComplaintsCount = (overview?.complaints ?? []).filter((c) => c.status !== 'resolved').length;

  return (
    <DashboardLayout
      title="Platform Governance & Admin"
      subtitle="Verify organizations, monitor food safety compliance, and review audit logs."
      actions={
        <Link to="/analytics">
          <Button variant="outline" size="sm">
            Platform Analytics
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <LoadingState message="Loading governance overview..." />
      ) : error || !overview ? (
        <ErrorState message={error || 'Failed to load admin overview.'} onRetry={reload} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Pending Verifications"
              value={pendingUsers.length}
              sublabel="Donors & NGOs awaiting review"
              icon={<ShieldCheck className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              label="Registered Accounts"
              value={overview.users.length}
              sublabel="Across all 4 roles"
              icon={<Users className="h-5 w-5" />}
            />
            <StatCard
              label="Monitored Donations"
              value={(donations ?? []).length}
              sublabel="Active & historical batches"
              icon={<CheckCircle2 className="h-5 w-5" />}
              accent="emerald"
            />
            <StatCard
              label="Open Complaints"
              value={openComplaintsCount}
              sublabel="Escalations needing action"
              icon={<AlertCircle className="h-5 w-5" />}
              accent={openComplaintsCount > 0 ? 'amber' : 'neutral'}
            />
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#E7E2D2] bg-white p-1.5 w-fit">
            {(
              [
                ['verifications', `Pending Verifications (${pendingUsers.length})`],
                ['users', 'User Management'],
                ['donations', 'Donation Monitoring'],
                ['complaints', `Complaints (${openComplaintsCount})`],
                ['audit', 'Audit Logs'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-colors ${
                  tab === key ? 'bg-[#14532D] text-white' : 'text-[#52525B] hover:bg-[#FAF9F4]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'verifications' && (
            <Card>
              <CardHeader
                title="Pending Organization & Volunteer Verifications"
                description="Approve vetted partners before granting high-volume dispatch privileges"
              />
              {pendingUsers.length === 0 ? (
                <p className="text-sm text-[#52525B]">All partner applications are reviewed.</p>
              ) : (
                <div className="space-y-3">
                  {pendingUsers.map((u) => (
                    <div
                      key={u.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E7E2D2] p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#18181B]">
                            {u.organizationName || u.name}
                          </span>
                          <Badge tone="forest">{ROLE_LABELS[u.role]}</Badge>
                          <VerificationBadge status={u.verificationStatus} />
                        </div>
                        <p className="mt-1 text-xs text-[#52525B]">
                          {u.name} · {u.email} · {u.address}, {u.city}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleVerify(u.id, 'rejected')}
                        >
                          Reject
                        </Button>
                        <Button size="sm" onClick={() => void handleVerify(u.id, 'verified')}>
                          Approve Partner
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'users' && (
            <Card>
              <CardHeader
                title="User Directory"
                action={
                  <input
                    type="search"
                    placeholder="Search name, org, or email..."
                    aria-label="Search users"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="rounded-xl border border-[#E5E7EB] px-3 py-1.5 text-xs"
                  />
                }
              />
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E7E2D2] text-xs font-semibold uppercase text-[#71717A]">
                      <th className="py-2.5 pr-4">User / Org</th>
                      <th className="py-2.5 pr-4">Role</th>
                      <th className="py-2.5 pr-4">Verification</th>
                      <th className="py-2.5 pr-4">Account</th>
                      <th className="py-2.5 text-right">Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F0E6]">
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-[#18181B]">
                            {u.organizationName || u.name}
                          </p>
                          <p className="text-xs text-[#71717A]">
                            {u.name} · {u.email}
                          </p>
                        </td>
                        <td className="py-3 pr-4 text-xs">{ROLE_LABELS[u.role]}</td>
                        <td className="py-3 pr-4">
                          <VerificationBadge status={u.verificationStatus} />
                        </td>
                        <td className="py-3 pr-4">
                          <Badge tone={u.isActive ? 'emerald' : 'red'}>
                            {u.isActive ? 'Active' : 'Suspended'}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          {u.role !== 'admin' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleToggleActive(u.id)}
                            >
                              {u.isActive ? 'Suspend' : 'Activate'}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {tab === 'donations' && (
            <Card>
              <CardHeader
                title="Live Donation Monitoring"
                action={
                  <Button variant="outline" size="sm" onClick={() => void reloadDonations()}>
                    Refresh
                  </Button>
                }
              />
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E7E2D2] text-xs uppercase text-[#71717A]">
                      <th className="py-2.5 pr-4">Batch</th>
                      <th className="py-2.5 pr-4">Donor</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 pr-4">Safety</th>
                      <th className="py-2.5 text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F0E6]">
                    {(donations ?? []).map((don) => (
                      <tr key={don.id}>
                        <td className="py-3 pr-4 font-medium">
                          {don.foodName} ({don.quantityKg} kg)
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#52525B]">{don.donorOrganization}</td>
                        <td className="py-3 pr-4">
                          <DonationStatusBadge status={don.status} />
                        </td>
                        <td className="py-3 pr-4">
                          <SafetyStatusBadge status={don.safetyStatus} />
                        </td>
                        <td className="py-3 text-right space-x-2">
                          <Link to={`/safety/${don.id}`}>
                            <Button variant="outline" size="sm">
                              Safety Check
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {tab === 'complaints' && (
            <Card>
              <CardHeader title="Operational & Safety Complaints" />
              <div className="space-y-3">
                {overview.complaints.map((cmp) => (
                  <div
                    key={cmp.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#E7E2D2] p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#18181B]">{cmp.subject}</span>
                        <Badge tone={cmp.status === 'resolved' ? 'emerald' : 'amber'}>
                          {cmp.status}
                        </Badge>
                        <Badge tone={cmp.severity === 'high' ? 'red' : 'neutral'}>
                          {cmp.severity} severity
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-[#52525B]">
                        Reported by {cmp.reporterName} ({cmp.reporterRole}) ·{' '}
                        {formatDateTime(cmp.createdAt)}
                      </p>
                      <p className="mt-2 text-sm text-[#18181B]">{cmp.description}</p>
                      {cmp.resolutionNotes && (
                        <p className="mt-2 text-xs font-medium text-emerald-700">
                          Resolution: {cmp.resolutionNotes}
                        </p>
                      )}
                    </div>
                    {cmp.status !== 'resolved' && (
                      <Button size="sm" onClick={() => setResolvingComplaint(cmp)}>
                        Resolve
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {tab === 'audit' && (
            <Card>
              <CardHeader
                title="Immutable Audit Logs"
                description="Traceability for safety overrides, verifications, and claims"
              />
              <div className="space-y-2.5">
                {overview.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E2D2] bg-[#FAF9F4] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-[#14532D]" />
                      <span className="font-mono font-semibold text-[#18181B]">{log.action}</span>
                      <span className="text-[#52525B]">
                        by {log.actorName} ({log.actorRole}) on {log.target}
                      </span>
                    </div>
                    <span className="text-[#71717A]">{formatDateTime(log.timestamp)}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(resolvingComplaint)}
        onClose={() => setResolvingComplaint(null)}
        title="Resolve Complaint"
        description={resolvingComplaint?.subject}
      >
        <div className="space-y-4">
          <Textarea
            label="Resolution Notes"
            rows={3}
            placeholder="Document corrective action taken..."
            value={resolutionText}
            onChange={(e) => setResolutionText(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResolvingComplaint(null)}>
              Cancel
            </Button>
            <Button onClick={() => void handleResolveComplaint()}>Mark Resolved</Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};
