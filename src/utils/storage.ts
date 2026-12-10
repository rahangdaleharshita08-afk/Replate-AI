import { AuthTokens, User } from '@/types';

const TOKEN_KEY = 'replate_auth_tokens';
const USER_KEY = 'replate_auth_user';
const PREFS_KEY = 'replate_user_preferences';

export interface UserPreferences {
  emailAlerts: boolean;
  smsAlerts: boolean;
  safetyAlerts: boolean;
  weeklyImpactDigest: boolean;
}

const DEFAULT_PREFS: UserPreferences = {
  emailAlerts: true,
  smsAlerts: true,
  safetyAlerts: true,
  weeklyImpactDigest: true,
};

export const storage = {
  getTokens(): AuthTokens | null {
    try {
      const raw = localStorage.getItem(TOKEN_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthTokens;
    } catch {
      return null;
    }
  },

  setTokens(tokens: AuthTokens): void {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
  },

  clearTokens(): void {
    localStorage.removeItem(TOKEN_KEY);
  },

  getUser(): User | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  },

  setUser(user: User): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  clearUser(): void {
    localStorage.removeItem(USER_KEY);
  },

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },

  isTokenExpired(tokens: AuthTokens | null): boolean {
    if (!tokens) return true;
    // Refresh/expire 15 seconds early to prevent race conditions on outbound requests
    return Date.now() >= tokens.expiresAt - 15_000;
  },

  getPreferences(): UserPreferences {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return DEFAULT_PREFS;
      return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<UserPreferences>) };
    } catch {
      return DEFAULT_PREFS;
    }
  },

  setPreferences(prefs: UserPreferences): void {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  },
};
