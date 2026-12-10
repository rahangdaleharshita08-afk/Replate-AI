import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Upload, AlertTriangle } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Button, Card, Input, Select, Textarea } from '@/components/ui';
import { useAuth, useToast } from '@/hooks';
import { CreateDonationFormValues, createDonationSchema } from '@/utils/validationSchemas';
import { donationService } from '@/services/donationService';
import { assessStorageTemperature } from '@/utils/foodSafetyUtils';

const ALLERGEN_OPTIONS = [
  'Dairy',
  'Wheat / Gluten',
  'Tree Nuts',
  'Peanuts',
  'Soy',
  'Eggs',
  'Sesame',
  'Shellfish',
];

function toLocalDatetimeInput(offsetHours: number): string {
  const d = new Date(Date.now() + offsetHours * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const AddDonationPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateDonationFormValues>({
    resolver: zodResolver(createDonationSchema),
    defaultValues: {
      foodName: '',
      category: 'cooked_meals',
      quantityKg: 20,
      servings: 50,
      preparedAt: toLocalDatetimeInput(-1),
      expiryDeadline: toLocalDatetimeInput(5),
      storageCondition: 'hot_held',
      storageTempC: 63,
      allergens: [],
      pickupAddress: user?.address || '',
      city: user?.city || 'San Francisco',
      notes: '',
    },
  });

  const storageCondition = watch('storageCondition');
  const storageTempC = watch('storageTempC');
  const tempCheck = assessStorageTemperature(
    storageCondition,
    Number.isFinite(Number(storageTempC)) ? Number(storageTempC) : 0
  );

  const toggleAllergen = (item: string) => {
    const next = selectedAllergens.includes(item)
      ? selectedAllergens.filter((a) => a !== item)
      : [...selectedAllergens, item];
    setSelectedAllergens(next);
    setValue('allergens', next);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values: CreateDonationFormValues) => {
    if (!user) return;
    try {
      const created = await donationService.createDonation(
        {
          ...values,
          preparedAt: new Date(values.preparedAt).toISOString(),
          expiryDeadline: new Date(values.expiryDeadline).toISOString(),
          allergens: selectedAllergens,
          imageUrl: imagePreview,
        },
        user
      );
      showToast({
        variant: 'success',
        title: 'Surplus donation listed',
        description: `${created.foodName} is ready for safety review and NGO matching.`,
      });
      navigate(`/donations/${created.id}`);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Could not publish donation',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <DashboardLayout
      title="Log New Food Donation"
      subtitle="Provide batch timestamps, holding temperature, and allergen declarations."
    >
      <Card className="max-w-3xl" padding="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Food Name / Batch Title"
              placeholder="e.g., Herb-Roasted Vegetable & Quinoa Trays"
              required
              error={errors.foodName?.message}
              {...register('foodName')}
            />
            <Select
              label="Food Category"
              required
              error={errors.category?.message}
              options={[
                { value: 'cooked_meals', label: 'Cooked Meals' },
                { value: 'bakery_pastry', label: 'Bakery & Pastry' },
                { value: 'fresh_produce', label: 'Fresh Produce' },
                { value: 'dairy_chilled', label: 'Dairy & Chilled' },
                { value: 'packaged_dry', label: 'Packaged & Dry' },
                { value: 'beverages', label: 'Beverages' },
              ]}
              {...register('category')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Estimated Weight (kg)"
              type="number"
              step="0.5"
              required
              error={errors.quantityKg?.message}
              {...register('quantityKg')}
            />
            <Input
              label="Estimated Servings"
              type="number"
              required
              error={errors.servings?.message}
              {...register('servings')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Preparation Time"
              type="datetime-local"
              required
              error={errors.preparedAt?.message}
              {...register('preparedAt')}
            />
            <Input
              label="Expiry / Use-By Deadline"
              type="datetime-local"
              required
              error={errors.expiryDeadline?.message}
              {...register('expiryDeadline')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Storage Condition"
              required
              error={errors.storageCondition?.message}
              options={[
                { value: 'hot_held', label: 'Hot-Held (60°C or higher)' },
                { value: 'refrigerated', label: 'Refrigerated (0°C – 5°C)' },
                { value: 'frozen', label: 'Frozen (-18°C or below)' },
                { value: 'ambient', label: 'Ambient (10°C – 26°C)' },
              ]}
              {...register('storageCondition')}
            />
            <Input
              label="Current Measured Temperature (°C)"
              type="number"
              step="0.5"
              required
              hint={`Target: ${tempCheck.recommendedRangeLabel}`}
              error={errors.storageTempC?.message}
              {...register('storageTempC')}
            />
          </div>

          {!tempCheck.withinRange && tempCheck.warningMessage && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-semibold">Temperature Warning</p>
                <p className="mt-0.5">{tempCheck.warningMessage}</p>
              </div>
            </div>
          )}

          <div>
            <span className="block text-sm font-medium text-[#18181B]">
              Allergens Present (Select all that apply)
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALLERGEN_OPTIONS.map((item) => {
                const active = selectedAllergens.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleAllergen(item)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#14532D] bg-[#DCE8D8] text-[#14532D]'
                        : 'border-[#E5E7EB] bg-white text-[#52525B] hover:bg-[#FAF9F4]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Pickup Street Address"
              required
              error={errors.pickupAddress?.message}
              {...register('pickupAddress')}
            />
            <Input
              label="City"
              required
              error={errors.city?.message}
              {...register('city')}
            />
          </div>

          <Textarea
            label="Packaging & Loading Dock Notes"
            rows={3}
            placeholder="Describe container count, dock access, or reheating notes..."
            error={errors.notes?.message}
            {...register('notes')}
          />

          <div>
            <label
              htmlFor="donation-photo"
              className="block text-sm font-medium text-[#18181B]"
            >
              Batch Photo (Optional)
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              <label
                htmlFor="donation-photo"
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#C5DAC0] bg-[#FAF9F4] px-4 py-3 text-xs font-medium text-[#14532D] hover:bg-[#F4F8F2]"
              >
                <Upload className="h-4 w-4" />
                Upload Packaging Photo
                <input
                  id="donation-photo"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </label>
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Uploaded food batch preview"
                  className="h-16 w-24 rounded-xl border border-[#E7E2D2] object-cover"
                />
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E7E2D2] pt-5">
            <Button variant="outline" onClick={() => navigate('/donor')}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Publish Donation
            </Button>
          </div>
        </form>
      </Card>
    </DashboardLayout>
  );
};
