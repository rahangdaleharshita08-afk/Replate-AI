import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Badge, Button, Card, CardHeader, Input } from '@/components/ui';
import { useApiMode, useToast } from '@/hooks';
import { authService } from '@/services/authService';
import { storage, UserPreferences } from '@/utils/storage';
import { PasswordChangeFormValues, passwordChangeSchema } from '@/utils/validationSchemas';

export const SettingsPage: React.FC = () => {
  const { mode, apiBaseUrl, isMockActive } = useApiMode();
  const { showToast } = useToast();
  const [prefs, setPrefs] = useState<UserPreferences>(() => storage.getPreferences());

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordChangeFormValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const togglePref = (key: keyof UserPreferences) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    storage.setPreferences(next);
    showToast({ variant: 'success', title: 'Notification preferences saved' });
  };

  const onChangePassword = async (values: PasswordChangeFormValues) => {
    try {
      const res = await authService.changePassword(values.currentPassword, values.newPassword);
      showToast({ variant: 'success', title: res.message });
      reset();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Password update failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <DashboardLayout
      title="Settings & Diagnostics"
      subtitle="Configure notification preferences, password security, and API environment status."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Notification Preferences"
            description="Control how RePlate AI alerts you about rescue events"
          />
          <div className="space-y-3">
            {(
              [
                ['emailAlerts', 'Email Rescue Alerts', 'Receive instant match & claim emails'],
                ['smsAlerts', 'SMS Dispatch Alerts', 'Urgent pickup window reminders'],
                ['safetyAlerts', 'Food Safety Warnings', 'Temperature and expiry notifications'],
                ['weeklyImpactDigest', 'Weekly Impact Digest', 'Summary of kg rescued and meals'],
              ] as const
            ).map(([key, label, desc]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-4 rounded-xl border border-[#E7E2D2] p-3.5 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-medium text-[#18181B]">{label}</p>
                  <p className="text-xs text-[#52525B]">{desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={() => togglePref(key)}
                  className="h-4 w-4 rounded border-gray-300 text-[#14532D]"
                />
              </label>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Change Password" />
            <form onSubmit={handleSubmit(onChangePassword)} className="space-y-3.5">
              <Input
                label="Current Password"
                type="password"
                error={errors.currentPassword?.message}
                {...register('currentPassword')}
              />
              <Input
                label="New Password"
                type="password"
                error={errors.newPassword?.message}
                {...register('newPassword')}
              />
              <Input
                label="Confirm New Password"
                type="password"
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
              <Button type="submit" isLoading={isSubmitting}>
                Update Password
              </Button>
            </form>
          </Card>

          <Card>
            <CardHeader title="API Connection Diagnostics" />
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-[#52525B]">Backend Base URL</dt>
                <dd className="font-mono text-[#18181B]">{apiBaseUrl}/api/v1</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#52525B]">Active Data Mode</dt>
                <dd>
                  <Badge tone={isMockActive ? 'amber' : 'emerald'}>
                    {mode === 'live_api'
                      ? 'Live FastAPI'
                      : mode === 'mock_fallback'
                        ? 'Mock Fallback'
                        : 'Mock Sandbox'}
                  </Badge>
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};
