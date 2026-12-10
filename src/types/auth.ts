export type UserRole = 'donor' | 'ngo' | 'volunteer' | 'admin';

export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organizationName?: string;
  phone: string;
  address: string;
  city: string;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  avatarUrl?: string;
  createdAt: string;
  // Role-specific metadata
  donorType?: 'restaurant' | 'hotel' | 'catering' | 'bakery' | 'grocery' | 'corporate_cafeteria';
  ngoCapacityKg?: number;
  ngoCurrentLoadKg?: number;
  acceptedCategories?: string[];
  volunteerAvailability?: 'available' | 'busy' | 'offline';
  vehicleType?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number; // Epoch ms
  tokenType: 'Bearer';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: Exclude<UserRole, 'admin'>;
  organizationName?: string;
  phone: string;
  address: string;
  city: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}
