import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MapPin, Navigation, Package, Truck } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  StatCard,
} from '@/components/ui';
import { useAuth, useAsyncResource, useToast } from '@/hooks';
import { volunteerService } from '@/services/volunteerService';
import { authService } from '@/services/authService';
import { formatDateTime } from '@/utils/formatters';

export const VolunteerDashboardPage: React.FC = () => {
  const { user, updateCurrentUser } = useAuth();
  const { showToast } = useToast();
  const [availability, setAvailability] = useState<'available' | 'busy' | 'offline'>(
    user?.volunteerAvailability ?? 'available'
  );

  const {
    data: tasks,
    isLoading,
    error,
    reload,
  } = useAsyncResource(() => volunteerService.getTasks(), []);

  const handleAvailabilityChange = async (next: 'available' | 'busy' | 'offline') => {
    setAvailability(next);
    if (!user) return;
    try {
      const updated = await authService.updateProfile(user.id, { volunteerAvailability: next });
      updateCurrentUser(updated);
      showToast({ variant: 'success', title: `Availability set to ${next}` });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Could not update availability',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const activeTasks = (tasks ?? []).filter((t) => t.status !== 'delivered');
  const completedTasks = (tasks ?? []).filter((t) => t.status === 'delivered');

  return (
    <DashboardLayout
      title="Volunteer Rescue Dispatch"
      subtitle={`${user?.name} · ${user?.vehicleType || 'Rescue Vehicle'}`}
      actions={
        <div className="flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-white p-1">
          {(['available', 'busy', 'offline'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => void handleAvailabilityChange(status)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                availability === status
                  ? status === 'available'
                    ? 'bg-[#14532D] text-white'
                    : status === 'busy'
                      ? 'bg-amber-600 text-white'
                      : 'bg-zinc-700 text-white'
                  : 'text-[#52525B] hover:bg-[#FAF9F4]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      }
    >
      {isLoading ? (
        <LoadingState message="Loading assigned pickups and routes..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Active Pickups"
              value={activeTasks.length}
              sublabel="Assigned or in progress"
              icon={<Truck className="h-5 w-5" />}
            />
            <StatCard
              label="Completed Deliveries"
              value={completedTasks.length}
              sublabel="Confirmed with proof"
              icon={<CheckCircle2 className="h-5 w-5" />}
              accent="emerald"
            />
            <StatCard
              label="Current Status"
              value={availability.toUpperCase()}
              sublabel={user?.city || 'San Francisco'}
              icon={<Navigation className="h-5 w-5" />}
              accent={availability === 'available' ? 'forest' : 'amber'}
            />
          </div>

          <Card>
            <CardHeader
              title="Assigned Pickups & Delivery Queue"
              description="Open a task to confirm collection, view navigation, and upload delivery proof"
            />
            {activeTasks.length === 0 ? (
              <EmptyState
                title="No active pickup assignments"
                description="Keep your status Available to receive new nearby rescue dispatches."
              />
            ) : (
              <div className="space-y-3">
                {activeTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E2D2] p-4 hover:bg-[#FAF9F4]/60"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-[#18181B]">
                          {task.foodName}
                        </span>
                        <Badge tone="amber">{task.status.replace(/_/g, ' ')}</Badge>
                      </div>
                      <p className="text-xs text-[#52525B]">
                        <MapPin className="mr-1 inline h-3.5 w-3.5 text-[#14532D]" />
                        <strong>Pickup:</strong> {task.donorName} ({task.donorAddress})
                      </p>
                      <p className="text-xs text-[#52525B]">
                        <Package className="mr-1 inline h-3.5 w-3.5 text-emerald-700" />
                        <strong>Deliver to:</strong> {task.ngoName} ({task.ngoAddress}) ·{' '}
                        {task.distanceKm} km
                      </p>
                      <p className="text-xs text-[#71717A]">
                        Scheduled: {formatDateTime(task.scheduledPickupAt)} · Required Temp:{' '}
                        {task.requiredTempRangeC}
                      </p>
                    </div>
                    <Link to={`/volunteer/pickups/${task.id}`}>
                      <Button size="sm">Open Pickup Workflow</Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {completedTasks.length > 0 && (
            <Card>
              <CardHeader title="Completed Deliveries" />
              <div className="space-y-2.5">
                {completedTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E2D2] bg-[#FAF9F4] p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#18181B]">{task.foodName}</p>
                      <p className="text-xs text-[#52525B]">
                        {task.donorName} → {task.ngoName} · Signed by {task.recipientSignOff || 'Hub Staff'}
                      </p>
                    </div>
                    <Badge tone="emerald">Delivered</Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
