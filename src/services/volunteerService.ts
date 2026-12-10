import { apiClient } from '@/api/axiosClient';
import { mockAdapter } from '@/api/mock/mockAdapter';
import { PickupTaskStatus, VolunteerTask } from '@/types';
import { executeWithMockFallback } from './serviceRunner';

export const volunteerService = {
  getTasks(): Promise<VolunteerTask[]> {
    return executeWithMockFallback(
      async () => (await apiClient.get<VolunteerTask[]>('/volunteers/tasks')).data,
      () => mockAdapter.getVolunteerTasks()
    );
  },

  getTaskById(taskId: string): Promise<VolunteerTask> {
    return executeWithMockFallback(
      async () => (await apiClient.get<VolunteerTask>(`/volunteers/tasks/${taskId}`)).data,
      () => mockAdapter.getVolunteerTaskById(taskId)
    );
  },

  updateTaskStatus(
    taskId: string,
    status: PickupTaskStatus,
    details?: {
      collectionNotes?: string;
      deliveryNotes?: string;
      recipientSignOff?: string;
      proofImageUrl?: string;
    }
  ): Promise<VolunteerTask> {
    return executeWithMockFallback(
      async () =>
        (await apiClient.patch<VolunteerTask>(`/volunteers/tasks/${taskId}`, { status, ...details }))
          .data,
      () => mockAdapter.updateVolunteerTaskStatus(taskId, status, details)
    );
  },
};
