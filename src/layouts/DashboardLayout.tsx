import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bot,
  BrainCircuit,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  Settings,
  ShieldCheck,
  Truck,
  User as UserIcon,
  Users,
  X,
  FlaskConical,
} from 'lucide-react';
import { BrandMark } from '@/assets/Logo';
import { useAuth } from '@/context/AuthContext';
import { useApiMode } from '@/context/ApiModeContext';
import { getNavItemsForRole, NavItemConfig } from '@/routes/navigationConfig';
import { ROLE_LABELS, cn } from '@/utils/formatters';

const ICONS: Record<NavItemConfig['iconName'], React.ReactNode> = {
  LayoutDashboard: <LayoutDashboard className="h-4 w-4" />,
  PlusCircle: <PlusCircle className="h-4 w-4" />,
  MapPin: <MapPin className="h-4 w-4" />,
  ShieldCheck: <ShieldCheck className="h-4 w-4" />,
  BrainCircuit: <BrainCircuit className="h-4 w-4" />,
  BarChart3: <BarChart3 className="h-4 w-4" />,
  Bot: <Bot className="h-4 w-4" />,
  Truck: <Truck className="h-4 w-4" />,
  Users: <Users className="h-4 w-4" />,
  Bell: <Bell className="h-4 w-4" />,
  User: <UserIcon className="h-4 w-4" />,
  Settings: <Settings className="h-4 w-4" />,
};

export const DashboardLayout: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, actions, children }) => {
  const { user, logout } = useAuth();
  const { isMockActive, mode } = useApiMode();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return null;

  const navItems = getNavItemsForRole(user.role);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between px-4 py-5 border-b border-[#E7E2D2]">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size={30} />
            <div>
              <p className="text-sm font-semibold tracking-tight text-[#14532D]">RePlate AI</p>
              <p className="text-[11px] font-medium text-[#71717A]">{ROLE_LABELS[user.role]}</p>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-[#52525B] hover:bg-[#FAF9F4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-4 space-y-1 px-3" aria-label="Dashboard Navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={['/donor', '/ngo', '/volunteer', '/admin'].includes(item.to)}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[#DCE8D8] text-[#14532D]'
                    : 'text-[#52525B] hover:bg-[#FAF9F4] hover:text-[#18181B]'
                )
              }
            >
              {ICONS[item.iconName]}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-[#E7E2D2] p-3">
        <div className="rounded-xl bg-[#FAF9F4] p-3 mb-2">
          <p className="text-xs font-semibold text-[#18181B] truncate">{user.name}</p>
          <p className="text-[11px] text-[#71717A] truncate">
            {user.organizationName || user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF9F4] text-[#18181B]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#E7E2D2] bg-white">
        <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-68 max-w-[82vw] bg-white shadow-popover">
            {SidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {isMockActive && (
          <div className="flex items-center justify-center gap-2 border-b border-[#C5DAC0] bg-[#F4F8F2] px-4 py-1.5 text-xs text-[#14532D]">
            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
            <span>
              {mode === 'mock_fallback'
                ? 'Backend unreachable — running in labelled Development Mock Fallback mode.'
                : 'Development Sandbox Mode (Mock Data) — isolated from production backend.'}
            </span>
          </div>
        )}

        <header className="sticky top-0 z-20 border-b border-[#E7E2D2] bg-[#FAF9F4]/95 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation sidebar"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-lg border border-[#E5E7EB] bg-white p-2 text-[#18181B] hover:bg-[#FAF9F4]"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#18181B] truncate">
                  {title}
                </h1>
                {subtitle && <p className="text-xs sm:text-sm text-[#52525B] truncate">{subtitle}</p>}
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              {actions}
              <Link
                to="/notifications"
                aria-label="View notifications"
                className="rounded-xl border border-[#E5E7EB] bg-white p-2 text-[#52525B] hover:bg-[#FAF9F4] hover:text-[#14532D]"
              >
                <Bell className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
