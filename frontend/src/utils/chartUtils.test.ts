import { describe, it, expect } from 'vitest';
import {
  getMoodColor,
  getMoodCategory,
  formatChartDate,
  formatScreenTime,
  calculateHeatmapIntensity,
  getDayOfWeek,
  getDayName,
  getLastNDaysRange,
  MOOD_COLORS,
} from './chartUtils';

describe('chartUtils', () => {
  describe('getMoodColor', () => {
    it('should return positive color for high mood scores', () => {
      expect(getMoodColor(10)).toBe(MOOD_COLORS.positive);
      expect(getMoodColor(7)).toBe(MOOD_COLORS.positive);
    });

    it('should return neutral color for medium mood scores', () => {
      expect(getMoodColor(6)).toBe(MOOD_COLORS.neutral);
      expect(getMoodColor(4)).toBe(MOOD_COLORS.neutral);
    });

    it('should return low color for low mood scores', () => {
      expect(getMoodColor(3)).toBe(MOOD_COLORS.low);
      expect(getMoodColor(1)).toBe(MOOD_COLORS.low);
    });
  });

  describe('getMoodCategory', () => {
    it('should categorize mood scores correctly', () => {
      expect(getMoodCategory(10)).toBe('positive');
      expect(getMoodCategory(7)).toBe('positive');
      expect(getMoodCategory(6)).toBe('neutral');
      expect(getMoodCategory(4)).toBe('neutral');
      expect(getMoodCategory(3)).toBe('low');
      expect(getMoodCategory(1)).toBe('low');
    });
  });

  describe('formatChartDate', () => {
    it('should format date correctly', () => {
      expect(formatChartDate('2024-01-15')).toBe('Jan 15');
      expect(formatChartDate('2024-12-25')).toBe('Dec 25');
    });
  });

  describe('formatScreenTime', () => {
    it('should format minutes only', () => {
      expect(formatScreenTime(30)).toBe('30m');
      expect(formatScreenTime(59)).toBe('59m');
    });

    it('should format hours only', () => {
      expect(formatScreenTime(60)).toBe('1h');
      expect(formatScreenTime(120)).toBe('2h');
    });

    it('should format hours and minutes', () => {
      expect(formatScreenTime(90)).toBe('1h 30m');
      expect(formatScreenTime(150)).toBe('2h 30m');
    });
  });

  describe('calculateHeatmapIntensity', () => {
    it('should calculate intensity correctly', () => {
      // Low mood (3) + high screen time should have high intensity
      const intensity1 = calculateHeatmapIntensity(3, 240, 300);
      expect(intensity1).toBeGreaterThan(0.5);

      // High mood (9) + low screen time should have low intensity
      const intensity2 = calculateHeatmapIntensity(9, 60, 300);
      expect(intensity2).toBeLessThan(0.5);
    });

    it('should return values between 0 and 1', () => {
      const intensity = calculateHeatmapIntensity(5, 120, 240);
      expect(intensity).toBeGreaterThanOrEqual(0);
      expect(intensity).toBeLessThanOrEqual(1);
    });
  });

  describe('getDayOfWeek', () => {
    it('should return correct day numbers', () => {
      // January 1, 2024 was a Monday (day 1)
      expect(getDayOfWeek('2024-01-01')).toBe(1);
      // January 7, 2024 was a Sunday (day 0)
      expect(getDayOfWeek('2024-01-07')).toBe(0);
    });
  });

  describe('getDayName', () => {
    it('should return correct day names', () => {
      expect(getDayName(0)).toBe('Sunday');
      expect(getDayName(1)).toBe('Monday');
      expect(getDayName(6)).toBe('Saturday');
    });
  });

  describe('getLastNDaysRange', () => {
    it('should return correct date range', () => {
      const range = getLastNDaysRange(7);
      
      expect(range.startDate).toBeDefined();
      expect(range.endDate).toBeDefined();
      
      const startDate = new Date(range.startDate);
      const endDate = new Date(range.endDate);
      
      // Should be 6 days apart (7 days inclusive)
      const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      expect(daysDiff).toBe(6);
    });
  });
});