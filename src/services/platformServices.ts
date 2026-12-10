import { apiClient } from '@/api/axiosClient';
import { mockAdapter } from '@/api/mock/mockAdapter';
import {
  ActualVsPredictedPoint,
  AdminComplaint,
  AnalyticsDateRange,
  AnalyticsOverview,
  AppNotification,
  AssistantConversation,
  AuditLogEntry,
  FoodSafetyRecord,
  ModelMetricsSummary,
  SafetyStatus,
  SurplusPredictionInput,
  SurplusPredictionResult,
  User,
  VerificationStatus,
} from '@/types';
import { executeWithMockFallback } from './serviceRunner';

export const safetyService = {
  getRecords(): Promise<FoodSafetyRecord[]> {
    return executeWithMockFallback(
      async () => (await apiClient.get<FoodSafetyRecord[]>('/safety/records')).data,
      () => mockAdapter.getSafetyRecords()
    );
  },

  verifyDonationSafety(
    donationId: string,
    payload: {
      checklist: FoodSafetyRecord['checklist'];
      recordedTempC: number;
      inspectorNotes: string;
      status: SafetyStatus;
      verifierName: string;
    }
  ): Promise<FoodSafetyRecord> {
    return executeWithMockFallback(
      async () => (await apiClient.post<FoodSafetyRecord>(`/safety/${donationId}/verify`, payload)).data,
      () => mockAdapter.updateSafetyRecord(donationId, payload)
    );
  },
};

export const predictionService = {
  predictSurplus(input: SurplusPredictionInput): Promise<SurplusPredictionResult> {
    return executeWithMockFallback(
      async () => (await apiClient.post<SurplusPredictionResult>('/predictions/surplus', input)).data,
      () => mockAdapter.runSurplusPrediction(input)
    );
  },

  getModelMetrics(): Promise<{
    metrics: ModelMetricsSummary;
    series: ActualVsPredictedPoint[];
  }> {
    return executeWithMockFallback(
      async () =>
        (
          await apiClient.get<{ metrics: ModelMetricsSummary; series: ActualVsPredictedPoint[] }>(
            '/predictions/metrics'
          )
        ).data,
      () => mockAdapter.getModelMetrics()
    );
  },
};

export const analyticsService = {
  getOverview(range: AnalyticsDateRange, category: string): Promise<AnalyticsOverview> {
    return executeWithMockFallback(
      async () =>
        (
          await apiClient.get<AnalyticsOverview>('/analytics/overview', {
            params: { range, category },
          })
        ).data,
      () => mockAdapter.getAnalytics(range, category)
    );
  },
};

export const assistantService = {
  getConversations(): Promise<AssistantConversation[]> {
    return executeWithMockFallback(
      async () => (await apiClient.get<AssistantConversation[]>('/assistant/conversations')).data,
      () => mockAdapter.getConversations()
    );
  },

  sendMessage(conversationId: string, prompt: string): Promise<AssistantConversation> {
    return executeWithMockFallback(
      async () =>
        (
          await apiClient.post<AssistantConversation>(`/assistant/conversations/${conversationId}/messages`, {
            prompt,
          })
        ).data,
      () => mockAdapter.sendAssistantMessage(conversationId, prompt)
    );
  },

  createConversation(title?: string): Promise<AssistantConversation> {
    return executeWithMockFallback(
      async () => (await apiClient.post<AssistantConversation>('/assistant/conversations', { title })).data,
      () => mockAdapter.createConversation(title)
    );
  },

  deleteConversation(id: string): Promise<void> {
    return executeWithMockFallback(
      async () => {
        await apiClient.delete(`/assistant/conversations/${id}`);
      },
      () => mockAdapter.deleteConversation(id)
    );
  },
};

export const notificationService = {
  getNotifications(): Promise<AppNotification[]> {
    return executeWithMockFallback(
      async () => (await apiClient.get<AppNotification[]>('/notifications')).data,
      () => mockAdapter.getNotifications()
    );
  },

  markRead(id: string): Promise<void> {
    return executeWithMockFallback(
      async () => {
        await apiClient.patch(`/notifications/${id}/read`);
      },
      () => mockAdapter.markNotificationRead(id)
    );
  },

  markAllRead(): Promise<void> {
    return executeWithMockFallback(
      async () => {
        await apiClient.post('/notifications/read-all');
      },
      () => mockAdapter.markAllNotificationsRead()
    );
  },

  deleteNotification(id: string): Promise<void> {
    return executeWithMockFallback(
      async () => {
        await apiClient.delete(`/notifications/${id}`);
      },
      () => mockAdapter.deleteNotification(id)
    );
  },
};

export const adminService = {
  getOverview(): Promise<{
    users: User[];
    complaints: AdminComplaint[];
    auditLogs: AuditLogEntry[];
  }> {
    return executeWithMockFallback(
      async () =>
        (
          await apiClient.get<{
            users: User[];
            complaints: AdminComplaint[];
            auditLogs: AuditLogEntry[];
          }>('/admin/overview')
        ).data,
      () => mockAdapter.getAdminOverview()
    );
  },

  updateVerification(userId: string, status: VerificationStatus): Promise<User> {
    return executeWithMockFallback(
      async () =>
        (await apiClient.patch<User>(`/admin/users/${userId}/verification`, { status })).data,
      () => mockAdapter.updateUserVerification(userId, status)
    );
  },

  toggleUserActive(userId: string): Promise<User> {
    return executeWithMockFallback(
      async () => (await apiClient.patch<User>(`/admin/users/${userId}/toggle-active`)).data,
      () => mockAdapter.toggleUserActive(userId)
    );
  },

  resolveComplaint(complaintId: string, resolutionNotes: string): Promise<AdminComplaint> {
    return executeWithMockFallback(
      async () =>
        (
          await apiClient.post<AdminComplaint>(`/admin/complaints/${complaintId}/resolve`, {
            resolutionNotes,
          })
        ).data,
      () => mockAdapter.resolveComplaint(complaintId, resolutionNotes)
    );
  },
};
