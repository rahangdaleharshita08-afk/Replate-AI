import React from 'react';
import { cn } from '@/utils/formatters';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  padding = 'md',
  hoverable = false,
  ...props
}) => {
  const padClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-4'
        : padding === 'lg'
          ? 'p-6 sm:p-7'
          : 'p-5';

  return (
    <div
      className={cn(
        'rounded-2xl border border-[#E7E2D2] bg-white shadow-card',
        hoverable && 'transition-shadow duration-200 hover:shadow-card-hover',
        padClass,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, description, action, className }) => (
  <div className={cn('flex flex-wrap items-start justify-between gap-3 mb-4', className)}>
    <div>
      <h2 className="text-base font-semibold tracking-tight text-[#18181B]">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-[#52525B]">{description}</p>}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);
