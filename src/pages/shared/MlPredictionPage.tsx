import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrainCircuit, Info } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  Input,
  LoadingState,
  Select,
  StatCard,
} from '@/components/ui';
import { useAsyncResource, useToast } from '@/hooks';
import { predictionService } from '@/services/platformServices';
import { SurplusPredictionResult } from '@/types';
import { PredictionInputFormValues, predictionInputSchema } from '@/utils/validationSchemas';

export const MlPredictionPage: React.FC = () => {
  const { showToast } = useToast();
  const [prediction, setPrediction] = useState<SurplusPredictionResult | null>(null);

  const {
    data: modelData,
    isLoading,
    error,
    reload,
  } = useAsyncResource(() => predictionService.getModelMetrics(), []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PredictionInputFormValues>({
    resolver: zodResolver(predictionInputSchema),
    defaultValues: {
      donorCategory: 'catering',
      dayOfWeek: 'Friday',
      expectedCovers: 360,
      historicalAvgSurplusKg: 35,
      isWeekendOrHoliday: false,
      weatherCondition: 'clear',
      specialEventActive: false,
    },
  });

  const onSubmit = async (values: PredictionInputFormValues) => {
    try {
      const res = await predictionService.predictSurplus(values);
      setPrediction(res);
      showToast({
        variant: 'success',
        title: 'Surplus prediction generated',
        description: `Estimated ${res.predictedSurplusKg} kg (${res.predictedServings} servings)`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Prediction failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <DashboardLayout
      title="ML Surplus Prediction"
      subtitle="Forecast kitchen surplus volume and evaluate historical model performance."
    >
      {isLoading ? (
        <LoadingState message="Loading model evaluation metrics..." />
      ) : error || !modelData ? (
        <ErrorState message={error || 'Unable to load ML metrics.'} onRetry={reload} />
      ) : (
        <div className="space-y-6">
          {/* Honesty / Evaluation Scope Notice */}
          <div className="flex items-start gap-3 rounded-2xl border border-[#C5DAC0] bg-[#F4F8F2] p-4 text-xs text-[#14532D]">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <strong>Model Evaluation Scope:</strong>{' '}
              {modelData.metrics.isSampleBaseline
                ? `Displaying sample sandbox baseline metrics (${modelData.metrics.datasetScope}). Live production accuracy depends on your organization's historical FastAPI training pipeline.`
                : `Connected to ${modelData.metrics.modelVersion} (${modelData.metrics.datasetScope}).`}{' '}
              ML outputs support logistics planning only and never certify food safety.
            </div>
          </div>

          {/* Model Metrics KPIs */}
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Mean Absolute Error (MAE)"
              value={`${modelData.metrics.maeKg} kg`}
              sublabel={modelData.metrics.isSampleBaseline ? 'Sample baseline' : 'Live eval'}
              icon={<BrainCircuit className="h-5 w-5" />}
            />
            <StatCard
              label="Root Mean Squared Error (RMSE)"
              value={`${modelData.metrics.rmseKg} kg`}
              sublabel="Penalizes large variance"
              icon={<BrainCircuit className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              label="R² Coefficient"
              value={modelData.metrics.r2Score.toFixed(2)}
              sublabel={modelData.metrics.modelVersion}
              icon={<BrainCircuit className="h-5 w-5" />}
              accent="emerald"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Input Form */}
            <Card className="lg:col-span-5">
              <CardHeader
                title="Run Surplus Forecast"
                description="Enter upcoming service parameters"
              />
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Select
                  label="Kitchen / Donor Segment"
                  options={[
                    { value: 'catering', label: 'Event & Corporate Catering' },
                    { value: 'restaurant', label: 'Full-Service Restaurant' },
                    { value: 'hotel', label: 'Hotel Buffet & Banquet' },
                    { value: 'bakery', label: 'Retail Bakery' },
                  ]}
                  {...register('donorCategory')}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label="Day of Week"
                    options={[
                      'Monday',
                      'Tuesday',
                      'Wednesday',
                      'Thursday',
                      'Friday',
                      'Saturday',
                      'Sunday',
                    ].map((d) => ({ value: d, label: d }))}
                    {...register('dayOfWeek')}
                  />
                  <Select
                    label="Weather Forecast"
                    options={[
                      { value: 'clear', label: 'Clear / Mild' },
                      { value: 'rainy', label: 'Rainy (Lower walk-ins)' },
                      { value: 'extreme_heat', label: 'Extreme Heat' },
                      { value: 'cold', label: 'Cold Snap' },
                    ]}
                    {...register('weatherCondition')}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Expected Covers"
                    type="number"
                    error={errors.expectedCovers?.message}
                    {...register('expectedCovers')}
                  />
                  <Input
                    label="7-Day Avg Surplus (kg)"
                    type="number"
                    step="0.5"
                    error={errors.historicalAvgSurplusKg?.message}
                    {...register('historicalAvgSurplusKg')}
                  />
                </div>
                <div className="flex flex-wrap gap-4 pt-1 text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-gray-300 text-[#14532D]"
                      {...register('isWeekendOrHoliday')}
                    />
                    <span>Weekend / Holiday</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-gray-300 text-[#14532D]"
                      {...register('specialEventActive')}
                    />
                    <span>Special Event / Banquet</span>
                  </label>
                </div>

                <Button type="submit" className="w-full" isLoading={isSubmitting}>
                  Predict Expected Surplus
                </Button>
              </form>

              {prediction && (
                <div className="mt-5 rounded-2xl border border-[#C5DAC0] bg-[#F4F8F2] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#14532D]">
                      Forecast Result
                    </span>
                    <Badge tone="forest">
                      {prediction.sourceLabel === 'live_api' ? 'Live Model' : 'Sample Baseline'}
                    </Badge>
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-[#18181B] tabular-nums">
                    {prediction.predictedSurplusKg} kg{' '}
                    <span className="text-sm font-normal text-[#52525B]">
                      (~{prediction.predictedServings} servings)
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#52525B]">
                    Confidence interval: {prediction.confidenceLowerKg}–
                    {prediction.confidenceUpperKg} kg
                  </p>
                  <p className="mt-2 text-xs text-[#14532D]">{prediction.recommendedAction}</p>
                </div>
              )}
            </Card>

            {/* Actual vs Predicted Chart */}
            <Card className="lg:col-span-7">
              <CardHeader
                title="Actual vs. Predicted Surplus (7-Day Window)"
                description="Comparing logged surplus weights against model predictions"
                action={
                  <Badge tone="neutral">
                    {modelData.metrics.isSampleBaseline ? 'Sample Series' : 'Live Series'}
                  </Badge>
                }
              />
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={modelData.series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D2" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#52525B' }} />
                    <YAxis unit=" kg" tick={{ fontSize: 12, fill: '#52525B' }} />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="actualKg"
                      name="Actual Surplus (kg)"
                      stroke="#14532D"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="predictedKg"
                      name="Predicted Surplus (kg)"
                      stroke="#10B981"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
