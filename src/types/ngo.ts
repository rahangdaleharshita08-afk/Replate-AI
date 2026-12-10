import { DonationStatus, FoodCategory, SafetyStatus } from './donation';

export interface NgoProfile {
  id: string;
  name: string;
  city: string;
  address: string;
  coordinates: { lat: number; lng: number };
  dailyCapacityKg: number;
  currentLoadKg: number;
  acceptedCategories: FoodCategory[];
  pickupWindowStart: string;
  pickupWindowEnd: string;
  hasRefrigeratedTransport: boolean;
  verified: boolean;
  contactPhone: string;
}

export interface NgoMatchRecommendation {
  ngo: NgoProfile;
  donationId: string;
  distanceKm: number;
  availableCapacityKg: number;
  categoryCompatible: boolean;
  deadlineCompatible: boolean;
  estimatedMatchScore: number; // 0-100 estimated score, clearly distinct from confirmed claim
  matchStatus: 'estimated_recommendation' | 'claim_requested' | 'confirmed_claim';
  rationale: string[];
}

export interface ClaimRequest {
  id: string;
  donationId: string;
  foodName: string;
  donorName: string;
  ngoId: string;
  ngoName: string;
  quantityKg: number;
  servings: number;
  status: 'requested' | 'confirmed' | 'rejected' | 'completed';
  requestedAt: string;
  pickupWindow: string;
  donationStatus: DonationStatus;
  safetyStatus: SafetyStatus;
}

export interface DistributionRecord {
  id: string;
  donationId: string;
  foodName: string;
  quantityKg: number;
  servingsDistributed: number;
  beneficiaryGroup: string;
  distributedAt: string;
  notes: string;
}
