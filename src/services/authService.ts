import { apiClient } from '@/api/axiosClient';
import { mockAdapter } from '@/api/mock/mockAdapter';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '@/types';
import { executeWithMockFallback } from './serviceRunner';

export const authService = {
  login(payload: LoginRequest): Promise<AuthResponse> {
    return executeWithMockFallback(
      async () => (await apiClient.post<AuthResponse>('/auth/login', payload)).data,
      () => mockAdapter.login(payload)
    );
  },

  register(payload: RegisterRequest): Promise<AuthResponse> {
    return executeWithMockFallback(
      async () => (await apiClient.post<AuthResponse>('/auth/register', payload)).data,
      () => mockAdapter.register(payload)
    );
  },

  getMe(): Promise<User> {
    return executeWithMockFallback(
      async () => (await apiClient.get<User>('/auth/me')).data,
      async () => {
        const users = (await mockAdapter.getAdminOverview()).users;
        return users[0];
      }
    );
  },

  updateProfile(userId: string, updates: Partial<User>): Promise<User> {
    return executeWithMockFallback(
      async () => (await apiClient.patch<User>('/users/me', updates)).data,
      () => mockAdapter.updateProfile(userId, updates)
    );
  },

  changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
    return executeWithMockFallback(
      async () =>
        (
          await apiClient.post<{ message: string }>('/auth/change-password', {
            currentPassword,
            newPassword,
          })
        ).data,
      async () => {
        await new Promise((r) => setTimeout(r, 200));
        return { message: 'Password updated in sandbox session.' };
      }
    );
  },
};
