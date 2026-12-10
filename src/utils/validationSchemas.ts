import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
  role: z.enum(['donor', 'ngo', 'volunteer']),
  organizationName: z.string().trim().optional(),
  phone: z.string().trim().min(7, 'Enter a valid phone number'),
  address: z.string().trim().min(5, 'Enter a street address'),
  city: z.string().trim().min(2, 'Enter your city'),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const createDonationSchema = z
  .object({
    foodName: z.string().trim().min(3, 'Food name must be at least 3 characters'),
    category: z.enum([
      'cooked_meals',
      'bakery_pastry',
      'fresh_produce',
      'dairy_chilled',
      'packaged_dry',
      'beverages',
    ]),
    quantityKg: z.coerce
      .number({ invalid_type_error: 'Enter weight in kg' })
      .positive('Quantity must be greater than 0')
      .max(5000, 'Maximum single listing is 5,000 kg'),
    servings: z.coerce
      .number({ invalid_type_error: 'Enter estimated servings' })
      .int('Servings must be a whole number')
      .positive('Servings must be greater than 0'),
    preparedAt: z.string().min(1, 'Preparation time is required'),
    expiryDeadline: z.string().min(1, 'Expiry / use-by deadline is required'),
    storageCondition: z.enum(['ambient', 'refrigerated', 'frozen', 'hot_held']),
    storageTempC: z.coerce.number({ invalid_type_error: 'Enter storage temperature in °C' }),
    allergens: z.array(z.string()).default([]),
    pickupAddress: z.string().trim().min(5, 'Pickup address is required'),
    city: z.string().trim().min(2, 'City is required'),
    notes: z.string().trim().max(500, 'Notes cannot exceed 500 characters').optional(),
  })
  .refine(
    (data) => new Date(data.expiryDeadline).getTime() > new Date(data.preparedAt).getTime(),
    {
      message: 'Expiry deadline must be after preparation time',
      path: ['expiryDeadline'],
    }
  );

export type CreateDonationFormValues = z.infer<typeof createDonationSchema>;

export const ngoCapacitySchema = z.object({
  dailyCapacityKg: z.coerce.number().min(10, 'Minimum capacity is 10 kg').max(10000),
  currentLoadKg: z.coerce.number().min(0, 'Current load cannot be negative'),
  pickupWindowStart: z.string().min(1, 'Start time required'),
  pickupWindowEnd: z.string().min(1, 'End time required'),
});

export type NgoCapacityFormValues = z.infer<typeof ngoCapacitySchema>;

export const predictionInputSchema = z.object({
  donorCategory: z.string().min(1),
  dayOfWeek: z.string().min(1),
  expectedCovers: z.coerce.number().int().min(10, 'Minimum 10 covers').max(20000),
  historicalAvgSurplusKg: z.coerce.number().min(0).max(5000),
  isWeekendOrHoliday: z.boolean(),
  weatherCondition: z.enum(['clear', 'rainy', 'extreme_heat', 'cold']),
  specialEventActive: z.boolean(),
});

export type PredictionInputFormValues = z.infer<typeof predictionInputSchema>;

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  organizationName: z.string().trim().optional(),
  phone: z.string().trim().min(7, 'Valid phone number required'),
  address: z.string().trim().min(5, 'Address is required'),
  city: z.string().trim().min(2, 'City is required'),
  vehicleType: z.string().trim().optional(),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(6, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type PasswordChangeFormValues = z.infer<typeof passwordChangeSchema>;
