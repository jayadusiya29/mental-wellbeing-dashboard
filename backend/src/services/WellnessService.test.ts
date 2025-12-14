import { WellnessService } from './WellnessService';

// Mock the models
jest.mock('../models/MoodEntry');
jest.mock('../models/ScreenTimeEntry');

import { MoodEntryModel } from '../models/MoodEntry';
import { ScreenTimeEntryModel } from '../models/ScreenTimeEntry';

const mockMoodEntryModel = MoodEntryModel as jest.Mocked<typeof MoodEntryModel>;
const mockScreenTimeEntryModel = ScreenTimeEntryModel as jest.Mocked<typeof ScreenTimeEntryModel>;

describe('WellnessService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock current date to be consistent
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2024-01-15'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('calculateWellnessScore', () => {
    it('should calculate wellness score with today\'s data', async () => {
      // Mock today's data
      mockMoodEntryModel.findByUserAndDate.mockResolvedValue({
        id: 1,
        userId: 1,
        date: new Date('2024-01-15'),
        moodScore: 8,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      mockScreenTimeEntryModel.findByUserAndDate.mockResolvedValue({
        id: 1,
        userId: 1,
        date: new Date('2024-01-15'),
        totalMinutes: 180, // 3 hours
        platformBreakdown: [],
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Mock averages
      mockMoodEntryModel.getAverageForUser.mockResolvedValue(7);
      mockScreenTimeEntryModel.getAverageForUser.mockResolvedValue(200);

      // Mock recent entries for trend calculation
      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue([
        {
          id: 1,
          userId: 1,
          date: new Date('2024-01-10'),
          moodScore: 6,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 2,
          userId: 1,
          date: new Date('2024-01-12'),
          moodScore: 7,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 3,
          userId: 1,
          date: new Date('2024-01-14'),
          moodScore: 8,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]);

      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue([
        {
          id: 1,
          userId: 1,
          date: new Date('2024-01-10'),
          totalMinutes: 240,
          platformBreakdown: [],
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 2,
          userId: 1,
          date: new Date('2024-01-12'),
          totalMinutes: 200,
          platformBreakdown: [],
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 3,
          userId: 1,
          date: new Date('2024-01-14'),
          totalMinutes: 180,
          platformBreakdown: [],
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]);

      const result = await WellnessService.calculateWellnessScore(1);

      expect(result).toMatchObject({
        score: expect.any(Number),
        level: expect.stringMatching(/^(excellent|good|fair|poor)$/),
        todaysMood: 8,
        todaysScreenTime: 180,
        recentTrend: expect.stringMatching(/^(improving|stable|declining)$/),
        comparisonToAverage: {
          moodComparison: expect.any(Number),
          screenTimeComparison: expect.any(Number)
        }
      });

      expect(result.score).toBeGreaterThan(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.todaysMood).toBe(8);
      expect(result.todaysScreenTime).toBe(180);
    });

    it('should handle missing today\'s data gracefully', async () => {
      // Mock no data for today
      mockMoodEntryModel.findByUserAndDate.mockRejectedValue(new Error('Mood entry not found'));
      mockScreenTimeEntryModel.findByUserAndDate.mockRejectedValue(new Error('Screen time entry not found'));

      // Mock averages
      mockMoodEntryModel.getAverageForUser.mockResolvedValue(7);
      mockScreenTimeEntryModel.getAverageForUser.mockResolvedValue(200);

      // Mock empty recent entries
      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue([]);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue([]);

      const result = await WellnessService.calculateWellnessScore(1);

      expect(result).toMatchObject({
        score: expect.any(Number),
        level: expect.stringMatching(/^(excellent|good|fair|poor)$/),
        todaysMood: undefined,
        todaysScreenTime: undefined,
        recentTrend: 'stable', // Should default to stable with insufficient data
        comparisonToAverage: {
          moodComparison: 0,
          screenTimeComparison: 0
        }
      });

      expect(result.score).toBeGreaterThan(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('should calculate correct wellness levels', async () => {
      // Mock no current data, use averages
      mockMoodEntryModel.findByUserAndDate.mockRejectedValue(new Error('Not found'));
      mockScreenTimeEntryModel.findByUserAndDate.mockRejectedValue(new Error('Not found'));
      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue([]);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue([]);

      // Test excellent score (high mood, low screen time)
      mockMoodEntryModel.getAverageForUser.mockResolvedValue(9);
      mockScreenTimeEntryModel.getAverageForUser.mockResolvedValue(120);

      const excellentResult = await WellnessService.calculateWellnessScore(1);
      expect(excellentResult.level).toBe('excellent');
      expect(excellentResult.score).toBeGreaterThanOrEqual(80);

      // Test poor score (low mood, high screen time)
      mockMoodEntryModel.getAverageForUser.mockResolvedValue(3);
      mockScreenTimeEntryModel.getAverageForUser.mockResolvedValue(600);

      const poorResult = await WellnessService.calculateWellnessScore(1);
      expect(poorResult.level).toBe('poor');
      expect(poorResult.score).toBeLessThan(50);
    });

    it('should calculate trend correctly', async () => {
      // Mock no current data
      mockMoodEntryModel.findByUserAndDate.mockRejectedValue(new Error('Not found'));
      mockScreenTimeEntryModel.findByUserAndDate.mockRejectedValue(new Error('Not found'));
      mockMoodEntryModel.getAverageForUser.mockResolvedValue(7);
      mockScreenTimeEntryModel.getAverageForUser.mockResolvedValue(200);

      // Mock improving trend (mood increasing)
      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue([
        {
          id: 1,
          userId: 1,
          date: new Date('2024-01-10'),
          moodScore: 5,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 2,
          userId: 1,
          date: new Date('2024-01-12'),
          moodScore: 7,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 3,
          userId: 1,
          date: new Date('2024-01-14'),
          moodScore: 8,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]);

      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue([]);

      const result = await WellnessService.calculateWellnessScore(1);
      expect(result.recentTrend).toBe('improving');
    });
  });
});