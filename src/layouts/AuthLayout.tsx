import React from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '@/assets/Logo';
import { useApiMode } from '@/context/ApiModeContext';

export const AuthLayout: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => {
  const { isMockActive } = useApiMode();

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#FAF9F4] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-7 text-center">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <BrandMark size={36} />
            <span className="text-xl font-semibold tracking-tight text-[#14532D]">RePlate AI</span>
          </Link>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-[#18181B]">{title}</h1>
          <p className="mt-1.5 text-sm text-[#52525B]">{subtitle}</p>
        </div>

        {isMockActive && (
          <div className="mb-4 rounded-xl border border-[#C5DAC0] bg-[#F4F8F2] px-3.5 py-2.5 text-xs text-[#14532D]">
            <strong>Sandbox Mode Active:</strong> Connected to the isolated local mock adapter for frontend preview.
          </div>
        )}

        <div className="rounded-2xl border border-[#E7E2D2] bg-white p-6 sm:p-7 shadow-card">
          {children}
        </div>
      </div>
    </div>
  );
};
