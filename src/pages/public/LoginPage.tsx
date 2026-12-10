import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useApiMode } from '@/context/ApiModeContext';
import { useToast } from '@/context/ToastContext';
import { LoginFormValues, loginSchema } from '@/utils/validationSchemas';
import { ROLE_HOME_ROUTES } from '@/utils/formatters';

const SANDBOX_ACCOUNTS = [
  { label: 'Donor', email: 'donor@replate.ai' },
  { label: 'NGO', email: 'ngo@replate.ai' },
  { label: 'Volunteer', email: 'volunteer@replate.ai' },
  { label: 'Admin', email: 'admin@replate.ai' },
];

export const LoginPage: React.FC = () => {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const { isMockActive } = useApiMode();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    clearSessionMessage();
    try {
      const response = await login(values);
      showToast({
        variant: 'success',
        title: `Welcome back, ${response.user.name}`,
      });
      const target = fromPath || ROLE_HOME_ROUTES[response.user.role];
      navigate(target, { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const fillSandboxAccount = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'ReplateDemo2026!', { shouldValidate: true });
  };

  return (
    <AuthLayout
      title="Sign in to RePlate AI"
      subtitle="Access your food rescue, matching, and safety workspace."
    >
      {sessionMessage && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
        >
          {sessionMessage}
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Work Email"
          type="email"
          placeholder="you@organization.org"
          autoComplete="email"
          required
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Password"
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          error={errors.password?.message}
          {...register('password')}
        />

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Sign In
        </Button>
      </form>

      {isMockActive && (
        <div className="mt-6 border-t border-[#E7E2D2] pt-4">
          <p className="text-xs font-medium text-[#52525B]">
            Sandbox Quick Fill (Mock Mode Only):
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {SANDBOX_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                onClick={() => fillSandboxAccount(acct.email)}
                className="rounded-xl border border-[#E5E7EB] bg-[#FAF9F4] px-3 py-2 text-left text-xs font-medium text-[#18181B] hover:border-[#14532D] hover:bg-[#F4F8F2] transition-colors"
              >
                <span className="block font-semibold text-[#14532D]">{acct.label}</span>
                <span className="block truncate text-[11px] text-[#71717A]">{acct.email}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-[#52525B]">
        New to RePlate AI?{' '}
        <Link to="/register" className="font-semibold text-[#14532D] hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
};
