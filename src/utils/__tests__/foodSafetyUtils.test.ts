import { describe, expect, it } from 'vitest';
import { assessStorageTemperature, isDonationExpired } from '../foodSafetyUtils';

describe('assessStorageTemperature', () => {
  it('flags refrigerated food above 5C as unsafe', () => {
    const result = assessStorageTemperature('refrigerated', 9);
    expect(result.withinRange).toBe(false);
    expect(result.warningMessage).toContain('outside safe chilled limits');
  });

  it('passes refrigerated food at 3.5C', () => {
    const result = assessStorageTemperature('refrigerated', 3.5);
    expect(result.withinRange).toBe(true);
    expect(result.warningMessage).toBeNull();
  });

  it('requires hot-held meals to be at least 60C', () => {
    expect(assessStorageTemperature('hot_held', 54).withinRange).toBe(false);
    expect(assessStorageTemperature('hot_held', 63).withinRange).toBe(true);
  });

  it('detects expired vs future deadlines accurately', () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    const future = new Date(Date.now() + 3_600_000).toISOString();
    expect(isDonationExpired(past)).toBe(true);
    expect(isDonationExpired(future)).toBe(false);
  });
});
