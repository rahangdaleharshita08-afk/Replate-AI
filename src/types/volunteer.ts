export type PickupTaskStatus =
  | 'assigned'
  | 'en_route_to_donor'
  | 'collected'
  | 'en_route_to_ngo'
  | 'delivered';

export interface VolunteerTask {
  id: string;
  donationId: string;
  foodName: string;
  quantityKg: number;
  servings: number;
  donorName: string;
  donorAddress: string;
  donorPhone: string;
  ngoName: string;
  ngoAddress: string;
  ngoPhone: string;
  distanceKm: number;
  scheduledPickupAt: string;
  expiryDeadline: string;
  storageCondition: string;
  requiredTempRangeC: string;
  status: PickupTaskStatus;
  collectedAt?: string;
  deliveredAt?: string;
  collectionNotes?: string;
  deliveryNotes?: string;
  proofImageUrl?: string;
  recipientSignOff?: string;
}
