export type FoodCategory =
  | 'cooked_meals'
  | 'bakery_pastry'
  | 'fresh_produce'
  | 'dairy_chilled'
  | 'packaged_dry'
  | 'beverages';

export type StorageCondition = 'ambient' | 'refrigerated' | 'frozen' | 'hot_held';

export type DonationStatus =
  | 'listed'
  | 'matched'
  | 'claimed'
  | 'pickup_scheduled'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'expired';

export type SafetyStatus = 'pending' | 'verified_safe' | 'flagged_unsafe' | 'expired';

export interface Donation {
  id: string;
  donorId: string;
  donorName: string;
  donorOrganization: string;
  foodName: string;
  category: FoodCategory;
  quantityKg: number;
  servings: number;
  preparedAt: string; // ISO datetime
  expiryDeadline: string; // ISO datetime
  storageCondition: StorageCondition;
  storageTempC: number;
  allergens: string[];
  pickupAddress: string;
  city: string;
  coordinates: { lat: number; lng: number };
  notes?: string;
  imageUrl?: string;
  status: DonationStatus;
  safetyStatus: SafetyStatus;
  matchedNgoId?: string;
  matchedNgoName?: string;
  assignedVolunteerId?: string;
  assignedVolunteerName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDonationPayload {
  foodName: string;
  category: FoodCategory;
  quantityKg: number;
  servings: number;
  preparedAt: string;
  expiryDeadline: string;
  storageCondition: StorageCondition;
  storageTempC: number;
  allergens: string[];
  pickupAddress: string;
  city: string;
  notes?: string;
  imageUrl?: string;
}

export interface DonationStats {
  totalDonations: number;
  totalKgRescued: number;
  totalMealsServed: number;
  activeListings: number;
  co2AvoidedKg: number;
  monthlyTrends: Array<{ month: string; kgRescued: number; meals: number; donations: number }>;
  categoryBreakdown: Array<{ category: string; kg: number; percentage: number }>;
}
