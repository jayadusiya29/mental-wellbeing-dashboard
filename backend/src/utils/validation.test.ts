import { ValidationUtils, ValidationError } from './validation';
import { CreateMoodEntryRequest, CreateScreenTimeRequest } from '../models/types';

describe('ValidationUtils', () => {
  describe('validateMoodScore', () => {
    it('should accept valid mood scores', () => {
      for (let i = 1; i <= 10; i++) {
        expect(() => ValidationUtils.validateMoodScore(i)).not.toThrow();
      }
    });

    it('should reject invalid mood scores', () => {
      expect(() => ValidationUtils.validateMoodScore(0)).toThrow('Mood score must be an integer between 1 and 10');
      expect(() => ValidationUtils.validateMoodScore(11)).toThrow('Mood score must be an integer between 1 and 10');
      expect(() => ValidationUtils.validateMoodScore(5.5)).toThrow('Mood score must be an integer between 1 and 10');
    });
  });

  describe('validateScreenTime', () => {
    it('should accept valid screen time', () => {
      expect(() => ValidationUtils.validateScreenTime(0)).not.toThrow();
      expect(() => ValidationUtils.validateScreenTime(720)).not.toThrow();
      expect(() => ValidationUtils.validateScreenTime(1440)).not.toThrow();
    });

    it('should reject invalid screen time', () => {
      expect(() => ValidationUtils.validateScreenTime(-1)).toThrow('Screen time must be between 0 and 1440 minutes');
      expect(() => ValidationUtils.validateScreenTime(1441)).toThrow('Screen time must be between 0 and 1440 minutes');
      expect(() => ValidationUtils.validateScreenTime(30.5)).toThrow('Screen time must be between 0 and 1440 minutes');
    });
  });

  describe('validateDate', () => {
    it('should accept valid past dates', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(() => ValidationUtils.validateDate(yesterday.toISOString().split('T')[0])).not.toThrow();
    });

    it('should reject future dates', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(() => ValidationUtils.validateDate(tomorrow.toISOString().split('T')[0]))
        .toThrow('Date cannot be in the future');
    });

    it('should reject invalid date formats', () => {
      expect(() => ValidationUtils.validateDate('invalid-date')).toThrow('Invalid date format');
    });
  });

  describe('validateMoodEntry', () => {
    it('should accept valid mood entry', () => {
      const validEntry: CreateMoodEntryRequest = {
        date: '2023-12-01',
        moodScore: 7,
        notes: 'Feeling good today',
        factors: ['exercise', 'good sleep']
      };

      expect(() => ValidationUtils.validateMoodEntry(validEntry)).not.toThrow();
    });

    it('should reject mood entry with invalid data', () => {
      const invalidEntry: CreateMoodEntryRequest = {
        date: '2023-12-01',
        moodScore: 15, // Invalid score
        notes: 'x'.repeat(1001), // Too long
        factors: new Array(11).fill('factor') // Too many factors
      };

      expect(() => ValidationUtils.validateMoodEntry(invalidEntry)).toThrow();
    });
  });

  describe('validateScreenTimeEntry', () => {
    it('should accept valid screen time entry', () => {
      const validEntry: CreateScreenTimeRequest = {
        date: '2023-12-01',
        totalMinutes: 120,
        platformBreakdown: [
          { platform: 'Instagram', minutes: 60, sessions: 5 },
          { platform: 'Twitter', minutes: 60, sessions: 3 }
        ]
      };

      expect(() => ValidationUtils.validateScreenTimeEntry(validEntry)).not.toThrow();
    });

    it('should reject screen time entry with mismatched breakdown', () => {
      const invalidEntry: CreateScreenTimeRequest = {
        date: '2023-12-01',
        totalMinutes: 120,
        platformBreakdown: [
          { platform: 'Instagram', minutes: 60, sessions: 5 },
          { platform: 'Twitter', minutes: 100, sessions: 3 } // Total is 160, not 120
        ]
      };

      expect(() => ValidationUtils.validateScreenTimeEntry(invalidEntry))
        .toThrow('Platform breakdown total does not match total minutes');
    });
  });

  describe('sanitizeString', () => {
    it('should trim and normalize whitespace', () => {
      expect(ValidationUtils.sanitizeString('  hello   world  ')).toBe('hello world');
      expect(ValidationUtils.sanitizeString('test\n\nstring')).toBe('test string');
    });
  });

  describe('isValidTimezone', () => {
    it('should validate timezone strings', () => {
      expect(ValidationUtils.isValidTimezone('UTC')).toBe(true);
      expect(ValidationUtils.isValidTimezone('America/New_York')).toBe(true);
      expect(ValidationUtils.isValidTimezone('Europe/London')).toBe(true);
      expect(ValidationUtils.isValidTimezone('Invalid/Timezone')).toBe(false);
    });
  });
});