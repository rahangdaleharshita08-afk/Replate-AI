import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/ui';
import { useAsyncResource, useToast } from '@/hooks';
import { notificationService } from '@/services/platformServices';
import { AppNotification } from '@/types';
import { formatDateTime } from '@/utils/formatters';

export const NotificationsPage: React.FC = () => {
  const { showToast } = useToast();
  const [filter, setFilter] = useState<'all' | 'unread' | AppNotification['category']>('all');

  const {
    data: notifications,
    isLoading,
    error,
    reload,
    setData,
  } = useAsyncResource(() => notificationService.getNotifications(), []);

  const filtered = useMemo(() => {
    const list = notifications ?? [];
    if (filter === 'all') return list;
    if (filter === 'unread') return list.filter((n) => !n.isRead);
    return list.filter((n) => n.category === filter);
  }, [notifications, filter]);

  const handleMarkRead = async (id: string) => {
    await notificationService.markRead(id);
    setData((prev) => (prev ?? []).map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const handleMarkAllRead = async () => {
    await notificationService.markAllRead();
    setData((prev) => (prev ?? []).map((n) => ({ ...n, isRead: true })));
    showToast({ variant: 'success', title: 'All notifications marked as read' });
  };

  const handleDelete = async (id: string) => {
    await notificationService.deleteNotification(id);
    setData((prev) => (prev ?? []).filter((n) => n.id !== id));
  };

  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Real-time alerts for NGO claims, safety blocks, and volunteer pickups."
      actions={
        <Button
          variant="outline"
          size="sm"
          leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
          onClick={() => void handleMarkAllRead()}
        >
          Mark All Read
        </Button>
      }
    >
      {isLoading ? (
        <LoadingState message="Loading notifications..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'unread', 'claims', 'safety', 'pickups'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  filter === tab
                    ? 'border-[#14532D] bg-[#14532D] text-white'
                    : 'border-[#E7E2D2] bg-white text-[#52525B] hover:bg-[#FAF9F4]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="All caught up"
              description="No notifications match the selected filter."
            />
          ) : (
            <div className="space-y-2.5">
              {filtered.map((n) => (
                <Card
                  key={n.id}
                  padding="sm"
                  className={n.isRead ? 'bg-white' : 'border-[#C5DAC0] bg-[#F4F8F2]/60'}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 rounded-lg bg-[#DCE8D8] p-2 text-[#14532D]">
                        <Bell className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-[#18181B]">{n.title}</h3>
                          {!n.isRead && <Badge tone="emerald">Unread</Badge>}
                          <Badge tone="neutral">{n.category}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-[#52525B]">{n.message}</p>
                        <p className="mt-1 text-[11px] text-[#71717A]">
                          {formatDateTime(n.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {n.actionUrl && (
                        <Link to={n.actionUrl}>
                          <Button variant="outline" size="sm">
                            Open
                          </Button>
                        </Link>
                      )}
                      {!n.isRead && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleMarkRead(n.id)}
                        >
                          Mark read
                        </Button>
                      )}
                      <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => void handleDelete(n.id)}
                        className="rounded-lg p-1.5 text-[#71717A] hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
