import React from 'react';
import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export const LoadingState: React.FC<{ message?: string }> = ({
  message = 'Loading latest data...',
}) => (
  <div
    role="status"
    className="flex flex-col items-center justify-center rounded-2xl border border-[#E7E2D2] bg-white p-10 text-center"
  >
    <Loader2 className="h-7 w-7 animate-spin text-[#14532D]" aria-hidden="true" />
    <p className="mt-3 text-sm font-medium text-[#52525B]">{message}</p>
  </div>
);

export const ErrorState: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
}> = ({ title = 'Unable to load data', message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 p-8 text-center"
  >
    <AlertTriangle className="h-7 w-7 text-red-600" aria-hidden="true" />
    <h3 className="mt-3 text-sm font-semibold text-red-900">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-red-700">{message}</p>
    {onRetry && (
      <Button
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={onRetry}
        leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
      >
        Try again
      </Button>
    )}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6D1C2] bg-[#FAF9F4] p-10 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCE8D8] text-[#14532D]">
      <Inbox className="h-5 w-5" aria-hidden="true" />
    </div>
    <h3 className="mt-3 text-sm font-semibold text-[#18181B]">{title}</h3>
    <p className="mt-1 max-w-sm text-sm text-[#52525B]">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
