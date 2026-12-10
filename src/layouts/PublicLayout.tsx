import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import { BrandMark } from '@/assets/Logo';
import { useAuth } from '@/context/AuthContext';
import { ROLE_HOME_ROUTES } from '@/utils/formatters';
import { Button } from '@/components/ui';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F4] text-[#18181B]">
      <header className="sticky top-0 z-30 border-b border-[#E7E2D2] bg-[#FAF9F4]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size={32} />
            <div>
              <span className="text-base font-semibold tracking-tight text-[#14532D]">
                RePlate AI
              </span>
              <span className="hidden sm:block text-[11px] text-[#52525B] leading-none">
                Predict Surplus. Rescue Food.
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52525B]" aria-label="Primary">
            <a href="/#how-it-works" className="hover:text-[#14532D] transition-colors">
              How it works
            </a>
            <a href="/#features" className="hover:text-[#14532D] transition-colors">
              Platform
            </a>
            <a href="/#ai-preview" className="hover:text-[#14532D] transition-colors">
              AI Preview
            </a>
            <a href="/#stories" className="hover:text-[#14532D] transition-colors">
              Impact Stories
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated && user ? (
              <Link to={ROLE_HOME_ROUTES[user.role]}>
                <Button size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <NavLink to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </NavLink>
                <NavLink to="/register">
                  <Button size="sm">Get Started</Button>
                </NavLink>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden rounded-lg p-2 text-[#18181B] hover:bg-[#F3F0E6]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#E7E2D2] bg-white px-4 py-4 space-y-3">
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium text-[#52525B]"
            >
              How it works
            </a>
            <a
              href="/#features"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium text-[#52525B]"
            >
              Platform
            </a>
            <a
              href="/#ai-preview"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium text-[#52525B]"
            >
              AI Preview
            </a>
            <div className="pt-2 flex flex-col gap-2 border-t border-[#E7E2D2]">
              {isAuthenticated && user ? (
                <Link to={ROLE_HOME_ROUTES[user.role]} onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Open Dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full">
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full">Create Account</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
};
