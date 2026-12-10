import { apiClient } from '@/api/axiosClient';
import { mockAdapter } from '@/api/mock/mockAdapter';
import { CreateDonationPayload, Donation, DonationStats, User } from '@/types';
import { executeWithMockFallback } from './serviceRunner';

export const donationService = {
  getDonations(): Promise<Donation[]> {
    return executeWithMockFallback(
      async () => (await apiClient.get<Donation[]>('/donations')).data,
      () => mockAdapter.getDonations()
    );
  },

  getDonationById(id: string): Promise<Donation> {
    return executeWithMockFallback(
      async () => (await apiClient.get<Donation>(`/donations/${id}`)).data,
      () => mockAdapter.getDonationById(id)
    );
  },

  createDonation(payload: CreateDonationPayload, currentUser: User): Promise<Donation> {
    return executeWithMockFallback(
      async () => (await apiClient.post<Donation>('/donations', payload)).data,
      () => mockAdapter.createDonation(payload, currentUser)
    );
  },

  cancelDonation(id: string): Promise<Donation> {
    return executeWithMockFallback(
      async () => (await apiClient.post<Donation>(`/donations/${id}/cancel`)).data,
      () => mockAdapter.cancelDonation(id)
    );
  },

  getDonorStats(donorId?: string): Promise<DonationStats> {
    return executeWithMockFallback(
      async () => (await apiClient.get<DonationStats>('/donations/stats')).data,
      () => mockAdapter.getDonorStats(donorId)
    );
  },
};
