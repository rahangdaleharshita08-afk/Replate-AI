import React from 'react';
import { Card } from './Card';
import { cn } from '@/utils/formatters';

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  accent?: 'forest' | 'emerald' | 'amber' | 'neutral';
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sublabel,
  icon,
  accent = 'forest',
  className,
}) => {
  const iconBg =
    accent === 'emerald'
      ? 'bg-emerald-50 text-emerald-700'
      : accent === 'amber'
        ? 'bg-amber-50 text-amber-700'
        : accent === 'neutral'
          ? 'bg-zinc-100 text-zinc-700'
          : 'bg-[#DCE8D8] text-[#14532D]';

  return (
    <Card hoverable className={cn('flex items-start justify-between gap-4', className)}>
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-[#71717A]">{label}</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-[#18181B] tabular-nums">
          {value}
        </p>
        {sublabel && <p className="mt-1 text-xs text-[#52525B]">{sublabel}</p>}
      </div>
      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', iconBg)}>
        {icon}
      </div>
    </Card>
  );
};
