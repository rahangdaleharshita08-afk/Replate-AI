import { FoodCategory, StorageCondition, UserRole } from '@/types';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatRelativeDeadline(iso: string): { label: string; isExpired: boolean; isUrgent: boolean } {
  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) {
    return { label: 'Invalid date', isExpired: false, isUrgent: false };
  }
  const diffMs = target - Date.now();
  if (diffMs <= 0) {
    const pastHours = Math.abs(Math.round(diffMs / 3_600_000));
    return {
      label: pastHours < 1 ? 'Expired just now' : `Expired ${pastHours}h ago`,
      isExpired: true,
      isUrgent: true,
    };
  }
  const totalMins = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours < 2) {
    return { label: `${hours}h ${mins}m remaining`, isExpired: false, isUrgent: true };
  }
  if (hours < 24) {
    return { label: `${hours}h remaining`, isExpired: false, isUrgent: hours <= 4 };
  }
  const days = Math.floor(hours / 24);
  return { label: `${days}d ${hours % 24}h remaining`, isExpired: false, isUrgent: false };
}

export const CATEGORY_LABELS: Record<FoodCategory, string> = {
  cooked_meals: 'Cooked Meals',
  bakery_pastry: 'Bakery & Pastry',
  fresh_produce: 'Fresh Produce',
  dairy_chilled: 'Dairy & Chilled',
  packaged_dry: 'Packaged & Dry',
  beverages: 'Beverages',
};

export const STORAGE_LABELS: Record<StorageCondition, string> = {
  ambient: 'Ambient (15–25°C)',
  refrigerated: 'Refrigerated (0–4°C)',
  frozen: 'Frozen (-18°C or below)',
  hot_held: 'Hot-Held (60°C+)',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  donor: 'Food Donor',
  ngo: 'NGO Partner',
  volunteer: 'Rescue Volunteer',
  admin: 'Platform Admin',
};

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  donor: '/donor',
  ngo: '/ngo',
  volunteer: '/volunteer',
  admin: '/admin',
};

export function formatCategory(cat: FoodCategory): string {
  return CATEGORY_LABELS[cat] ?? cat;
}

export function formatStorage(cond: StorageCondition): string {
  return STORAGE_LABELS[cond] ?? cond;
}

export function formatNumber(val: number): string {
  return new Intl.NumberFormat('en-US').format(val);
}
