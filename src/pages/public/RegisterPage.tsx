import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button, Input, Select } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { RegisterFormValues, registerSchema } from '@/utils/validationSchemas';
import { ROLE_HOME_ROUTES } from '@/utils/formatters';

export const RegisterPage: React.FC = () => {
  const { register: registerAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'donor',
      name: '',
      email: '',
      password: '',
      organizationName: '',
      phone: '',
      address: '',
      city: '',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const response = await registerAccount(values);
      showToast({
        variant: 'success',
        title: 'Account created',
        description: 'Verification status is pending admin review.',
      });
      navigate(ROLE_HOME_ROUTES[response.user.role], { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  return (
    <AuthLayout
      title="Join RePlate AI"
      subtitle="Register as a food donor, verified NGO partner, or rescue volunteer."
    >
      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Select
          label="Account Role"
          required
          error={errors.role?.message}
          options={[
            { value: 'donor', label: 'Food Donor (Restaurant, Catering, Bakery, Grocery)' },
            { value: 'ngo', label: 'NGO / Community Kitchen Partner' },
            { value: 'volunteer', label: 'Food Rescue Volunteer Driver' },
          ]}
          {...register('role')}
        />

        <Input
          label="Full Name"
          placeholder="Jordan Patel"
          required
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label={selectedRole === 'volunteer' ? 'Fleet / Group Name (Optional)' : 'Organization Name'}
          placeholder={
            selectedRole === 'ngo'
              ? 'Bay Area Harvest Kitchen'
              : selectedRole === 'donor'
                ? 'GreenLeaf Bistro'
                : 'Independent Volunteer'
          }
          error={errors.organizationName?.message}
          {...register('organizationName')}
        />

        <Input
          label="Email Address"
          type="email"
          placeholder="jordan@organization.org"
          required
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="Min 8 chars, 1 uppercase, 1 number"
          required
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Phone"
            placeholder="+1 (415) 555-0199"
            required
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="City"
            placeholder="San Francisco"
            required
            error={errors.city?.message}
            {...register('city')}
          />
        </div>

        <Input
          label="Street Address"
          placeholder="420 Market St"
          required
          error={errors.address?.message}
          {...register('address')}
        />

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Create Account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#52525B]">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-[#14532D] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
};
