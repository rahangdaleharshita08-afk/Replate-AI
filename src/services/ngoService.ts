import { apiClient } from '@/api/axiosClient';
import { mockAdapter } from '@/api/mock/mockAdapter';
import { ClaimRequest, DistributionRecord, NgoMatchRecommendation, NgoProfile } from '@/types';
import { executeWithMockFallback } from './serviceRunner';

export const ngoService = {
  getNgos(): Promise<NgoProfile[]> {
    return executeWithMockFallback(
      async () => (await apiClient.get<NgoProfile[]>('/ngos')).data,
      () => mockAdapter.getNgos()
    );
  },

  getMatchesForDonation(donationId: string): Promise<NgoMatchRecommendation[]> {
    return executeWithMockFallback(
      async () =>
        (await apiClient.get<NgoMatchRecommendation[]>(`/matching/donations/${donationId}`)).data,
      () => mockAdapter.getNgoMatchesForDonation(donationId)
    );
  },

  claimDonation(donationId: string, ngoId: string): Promise<ClaimRequest> {
    return executeWithMockFallback(
      async () =>
        (await apiClient.post<ClaimRequest>(`/donations/${donationId}/claim`, { ngoId })).data,
      () => mockAdapter.claimDonation(donationId, ngoId)
    );
  },

  getClaims(): Promise<ClaimRequest[]> {
    return executeWithMockFallback(
      async () => (await apiClient.get<ClaimRequest[]>('/ngos/claims')).data,
      () => mockAdapter.getNgoClaims()
    );
  },

  getDistributions(): Promise<DistributionRecord[]> {
    return executeWithMockFallback(
      async () => (await apiClient.get<DistributionRecord[]>('/ngos/distributions')).data,
      () => mockAdapter.getNgoDistributions()
    );
  },

  updateCapacity(
    ngoId: string,
    updates: Pick<NgoProfile, 'dailyCapacityKg' | 'currentLoadKg' | 'pickupWindowStart' | 'pickupWindowEnd'>
  ): Promise<NgoProfile> {
    return executeWithMockFallback(
      async () => (await apiClient.patch<NgoProfile>(`/ngos/${ngoId}/capacity`, updates)).data,
      () => mockAdapter.updateNgoCapacity(ngoId, updates)
    );
  },
};
