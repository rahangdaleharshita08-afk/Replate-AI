import { StorageCondition } from '@/types';

export interface TempAssessment {
  withinRange: boolean;
  recommendedRangeLabel: string;
  minC: number;
  maxC: number;
  warningMessage: string | null;
}

export function assessStorageTemperature(
  condition: StorageCondition,
  tempC: number
): TempAssessment {
  switch (condition) {
    case 'refrigerated': {
      const within = tempC >= 0 && tempC <= 5;
      return {
        withinRange: within,
        recommendedRangeLabel: '0°C to 5°C',
        minC: 0,
        maxC: 5,
        warningMessage: within
          ? null
          : `Recorded temperature (${tempC}°C) is outside safe chilled limits (0°C–5°C). Risk of bacterial growth.`,
      };
    }
    case 'frozen': {
      const within = tempC <= -15;
      return {
        withinRange: within,
        recommendedRangeLabel: '-18°C or lower',
        minC: -25,
        maxC: -15,
        warningMessage: within
          ? null
          : `Recorded temperature (${tempC}°C) exceeds frozen threshold (-15°C max). Inspect for thawing.`,
      };
    }
    case 'hot_held': {
      const within = tempC >= 60;
      return {
        withinRange: within,
        recommendedRangeLabel: '60°C or higher',
        minC: 60,
        maxC: 85,
        warningMessage: within
          ? null
          : `Recorded temperature (${tempC}°C) is below hot-holding safety threshold (60°C). Do not distribute without verified reheating/clearance.`,
      };
    }
    case 'ambient':
    default: {
      const within = tempC >= 10 && tempC <= 26;
      return {
        withinRange: within,
        recommendedRangeLabel: '10°C to 26°C',
        minC: 10,
        maxC: 26,
        warningMessage: within
          ? null
          : `Ambient storage (${tempC}°C) is outside recommended 10°C–26°C range.`,
      };
    }
  }
}

export function isDonationExpired(expiryDeadlineIso: string): boolean {
  const deadline = new Date(expiryDeadlineIso).getTime();
  return !Number.isNaN(deadline) && deadline <= Date.now();
}
