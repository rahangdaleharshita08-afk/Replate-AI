import { UserRole } from '@/types';

export interface NavItemConfig {
  label: string;
  to: string;
  iconName:
    | 'LayoutDashboard'
    | 'PlusCircle'
    | 'MapPin'
    | 'ShieldCheck'
    | 'BrainCircuit'
    | 'BarChart3'
    | 'Bot'
    | 'Truck'
    | 'Users'
    | 'Bell'
    | 'User'
    | 'Settings';
  roles: UserRole[];
}

export const ROLE_NAV_ITEMS: NavItemConfig[] = [
  {
    label: 'Donor Overview',
    to: '/donor',
    iconName: 'LayoutDashboard',
    roles: ['donor'],
  },
  {
    label: 'Add Donation',
    to: '/donor/donations/new',
    iconName: 'PlusCircle',
    roles: ['donor'],
  },
  {
    label: 'NGO Hub',
    to: '/ngo',
    iconName: 'LayoutDashboard',
    roles: ['ngo'],
  },
  {
    label: 'Volunteer Hub',
    to: '/volunteer',
    iconName: 'LayoutDashboard',
    roles: ['volunteer'],
  },
  {
    label: 'Admin Console',
    to: '/admin',
    iconName: 'LayoutDashboard',
    roles: ['admin'],
  },
  {
    label: 'NGO Matching Map',
    to: '/matching',
    iconName: 'MapPin',
    roles: ['donor', 'ngo', 'admin'],
  },
  {
    label: 'Food Safety',
    to: '/safety',
    iconName: 'ShieldCheck',
    roles: ['donor', 'ngo', 'volunteer', 'admin'],
  },
  {
    label: 'Surplus ML',
    to: '/predictions',
    iconName: 'BrainCircuit',
    roles: ['donor', 'ngo', 'admin'],
  },
  {
    label: 'Analytics',
    to: '/analytics',
    iconName: 'BarChart3',
    roles: ['donor', 'ngo', 'admin'],
  },
  {
    label: 'AI Assistant',
    to: '/assistant',
    iconName: 'Bot',
    roles: ['donor', 'ngo', 'volunteer', 'admin'],
  },
  {
    label: 'Notifications',
    to: '/notifications',
    iconName: 'Bell',
    roles: ['donor', 'ngo', 'volunteer', 'admin'],
  },
  {
    label: 'Profile',
    to: '/profile',
    iconName: 'User',
    roles: ['donor', 'ngo', 'volunteer', 'admin'],
  },
  {
    label: 'Settings',
    to: '/settings',
    iconName: 'Settings',
    roles: ['donor', 'ngo', 'volunteer', 'admin'],
  },
];

export function getNavItemsForRole(role: UserRole): NavItemConfig[] {
  return ROLE_NAV_ITEMS.filter((item) => item.roles.includes(role));
}
