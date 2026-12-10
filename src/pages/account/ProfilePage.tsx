import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  VerificationBadge,
} from '@/components/ui';
import { useAuth, useToast } from '@/hooks';
import { authService } from '@/services/authService';
import { ProfileFormValues, profileSchema } from '@/utils/validationSchemas';
import { ROLE_LABELS, formatDate } from '@/utils/formatters';

export const ProfilePage: React.FC = () => {
  const { user, updateCurrentUser } = useAuth();
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      name: user?.name || '',
      organizationName: user?.organizationName || '',
      phone: user?.phone || '',
      address: user?.address || '',
      city: user?.city || '',
      vehicleType: user?.vehicleType || '',
    },
  });

  if (!user) return null;

  const onSubmit = async (values: ProfileFormValues) => {
    try {
      const updated = await authService.updateProfile(user.id, values);
      updateCurrentUser(updated);
      showToast({ variant: 'success', title: 'Profile updated' });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Update failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <DashboardLayout
      title="Account Profile"
      subtitle="Manage your organization details and contact coordinates."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit">
          <CardHeader title="Identity & Verification" />
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-[#71717A]">Role</p>
              <Badge tone="forest" className="mt-1">
                {ROLE_LABELS[user.role]}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Verification Status</p>
              <div className="mt-1">
                <VerificationBadge status={user.verificationStatus} />
              </div>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Email</p>
              <p className="font-medium text-[#18181B]">{user.email}</p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Member Since</p>
              <p className="text-[#52525B]">{formatDate(user.createdAt)}</p>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-2" padding="lg">
          <CardHeader title="Organization & Contact Details" />
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                required
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Organization Name"
                error={errors.organizationName?.message}
                {...register('organizationName')}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Phone"
                required
                error={errors.phone?.message}
                {...register('phone')}
              />
              <Input
                label="City"
                required
                error={errors.city?.message}
                {...register('city')}
              />
            </div>
            <Input
              label="Street Address"
              required
              error={errors.address?.message}
              {...register('address')}
            />
            {user.role === 'volunteer' && (
              <Input
                label="Vehicle Type"
                placeholder="e.g., Insulated Cargo Van"
                error={errors.vehicleType?.message}
                {...register('vehicleType')}
              />
            )}
            <div className="flex justify-end pt-2">
              <Button type="submit" isLoading={isSubmitting}>
                Save Profile Changes
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
};
