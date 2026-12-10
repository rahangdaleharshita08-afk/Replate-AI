import { SafetyStatus, StorageCondition } from './donation';

export interface SafetyChecklistItem {
  id: string;
  label: string;
  description: string;
  passed: boolean;
}

export interface FoodSafetyRecord {
  id: string;
  donationId: string;
  foodName: string;
  category: string;
  preparedAt: string;
  expiryDeadline: string;
  storageCondition: StorageCondition;
  recordedTempC: number;
  recommendedTempMinC: number;
  recommendedTempMaxC: number;
  allergens: string[];
  status: SafetyStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  checklist: SafetyChecklistItem[];
  inspectorNotes: string;
  aiDisclaimer: string;
}

export interface SurplusPredictionInput {
  donorCategory: string;
  dayOfWeek: string;
  expectedCovers: number;
  historicalAvgSurplusKg: number;
  isWeekendOrHoliday: boolean;
  weatherCondition: 'clear' | 'rainy' | 'extreme_heat' | 'cold';
  specialEventActive: boolean;
}

export interface SurplusPredictionResult {
  predictedSurplusKg: number;
  predictedServings: number;
  confidenceLowerKg: number;
  confidenceUpperKg: number;
  recommendedAction: string;
  generatedAt: string;
  sourceLabel: 'live_api' | 'sample_baseline';
}

export interface ModelMetricsSummary {
  modelVersion: string;
  datasetScope: string;
  maeKg: number;
  rmseKg: number;
  r2Score: number;
  lastEvaluatedAt: string;
  isSampleBaseline: boolean;
}

export interface ActualVsPredictedPoint {
  date: string;
  actualKg: number;
  predictedKg: number;
}
