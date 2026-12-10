import React from 'react';
import { cn } from '@/utils/formatters';
import { DonationStatus, SafetyStatus, VerificationStatus } from '@/types';

type BadgeTone = 'neutral' | 'forest' | 'emerald' | 'amber' | 'red' | 'blue';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  forest: 'bg-[#DCE8D8] text-[#14532D] border-[#C5DAC0]',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  blue: 'bg-sky-50 text-sky-800 border-sky-200',
};

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}> = ({ children, tone = 'neutral', className }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
      TONE_CLASSES[tone],
      className
    )}
  >
    {children}
  </span>
);

export const DonationStatusBadge: React.FC<{ status: DonationStatus }> = ({ status }) => {
  const map: Record<DonationStatus, { label: string; tone: BadgeTone }> = {
    listed: { label: 'Listed', tone: 'blue' },
    matched: { label: 'Matched', tone: 'forest' },
    claimed: { label: 'Claimed', tone: 'forest' },
    pickup_scheduled: { label: 'Pickup Scheduled', tone: 'amber' },
    in_transit: { label: 'In Transit', tone: 'amber' },
    delivered: { label: 'Delivered', tone: 'emerald' },
    cancelled: { label: 'Cancelled', tone: 'neutral' },
    expired: { label: 'Expired', tone: 'red' },
  };
  const cfg = map[status];
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
};

export const SafetyStatusBadge: React.FC<{ status: SafetyStatus }> = ({ status }) => {
  const map: Record<SafetyStatus, { label: string; tone: BadgeTone }> = {
    pending: { label: 'Safety Pending', tone: 'amber' },
    verified_safe: { label: 'Verified Safe', tone: 'emerald' },
    flagged_unsafe: { label: 'Flagged Unsafe', tone: 'red' },
    expired: { label: 'Expired / Blocked', tone: 'red' },
  };
  const cfg = map[status];
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
};

export const VerificationBadge: React.FC<{ status: VerificationStatus }> = ({ status }) => {
  const map: Record<VerificationStatus, { label: string; tone: BadgeTone }> = {
    verified: { label: 'Verified', tone: 'emerald' },
    pending: { label: 'Pending Review', tone: 'amber' },
    rejected: { label: 'Rejected', tone: 'red' },
  };
  const cfg = map[status];
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
};
