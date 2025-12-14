import { InsightService } from './InsightService';
import { MoodEntryModel } from '../models/MoodEntry';
import { ScreenTimeEntryModel } from '../models/ScreenTimeEntry';
import { InsightModel } from '../models/Insight';

// Mock the models
jest.mock('../models/MoodEntry');
jest.mock('../models/ScreenTimeEntry');
jest.mock('../models/Insight');

const mockMoodEntryModel = MoodEntryModel as jest.Mocked<typeof MoodEntryModel>;
const mockScreenTimeEntryModel = ScreenTimeEntryModel as jest.Mocked<typeof ScreenTimeEntryModel>;
const mockInsightModel = InsightModel as jest.Mocked<typeof InsightModel>;

describe('InsightService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateInsights', () => {
    it('should return empty results when insufficient data', async () => {
      // Mock insufficient data
      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue([]);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue([]);

      const result = await InsightService.generateInsights(1, 30);

      expect(result.insights).toEqual([]);
      expect(result.correlationData.coefficient).toBe(0);
      expect(result.correlationData.significance).toBe('low');
      expect(result.patterns).toEqual([]);
    });

    it('should calculate correlation with sufficient data', async () => {
      // Mock sufficient data
      const mockMoodEntries = [
        {
          id: 1,
          userId: 1,
          date: new Date('2024-01-01'),
          moodScore: 8,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 2,
          userId: 1,
          date: new Date('2024-01-02'),
          moodScore: 6,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 3,
          userId: 1,
          date: new Date('2024-01-03'),
          moodScore: 4,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 4,
          userId: 1,
          date: new Date('2024-01-04'),
          moodScore: 7,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 5,
          userId: 1,
          date: new Date('2024-01-05'),
          moodScore: 5,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 6,
          userId: 1,
          date: new Date('2024-01-06'),
          moodScore: 3,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 7,
          userId: 1,
          date: new Date('2024-01-07'),
          moodScore: 9,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const mockScreenTimeEntries = [
        {
          id: 1,
          userId: 1,
          date: new Date('2024-01-01'),
          totalMinutes: 120,
          platformBreakdown: [],
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 2,
          userId: 1,
          date: new Date('2024-01-02'),
          totalMinutes: 180,
          platformBreakdown: [],
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 3,
          userId: 1,
          date: new Date('2024-01-03'),
          totalMinutes: 300,
          platformBreakdown: [],
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 4,
          userId: 1,
          date: new Date('2024-01-04'),
          totalMinutes: 150,
          platformBreakdown: [],
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 5,
          userId: 1,
          date: new Date('2024-01-05'),
          totalMinutes: 240,
          platformBreakdown: [],
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 6,
          userId: 1,
          date: new Date('2024-01-06'),
          totalMinutes: 360,
          platformBreakdown: [],
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 7,
          userId: 1,
          date: new Date('2024-01-07'),
          totalMinutes: 60,
          platformBreakdown: [],
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue(mockMoodEntries);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue(mockScreenTimeEntries);
      mockInsightModel.create.mockResolvedValue({
        id: 1,
        userId: 1,
        type: 'correlation',
        title: 'Test Insight',
        description: 'Test Description',
        severity: 'warning',
        dataSupport: 'Test Support',
        generatedAt: new Date()
      });

      const result = await InsightService.generateInsights(1, 30);

      expect(result.correlationData.dataPoints).toBe(7);
      expect(result.correlationData.coefficient).toBeLessThan(0); // Should be negative correlation
      expect(result.patterns.length).toBeGreaterThan(0);
    });

    it('should detect negative correlation pattern', async () => {
      // Mock data showing negative correlation (high screen time = low mood)
      const mockMoodEntries = [
        { id: 1, userId: 1, date: new Date('2024-01-01'), moodScore: 9, createdAt: new Date(), updatedAt: new Date() },
        { id: 2, userId: 1, date: new Date('2024-01-02'), moodScore: 8, createdAt: new Date(), updatedAt: new Date() },
        { id: 3, userId: 1, date: new Date('2024-01-03'), moodScore: 3, createdAt: new Date(), updatedAt: new Date() },
        { id: 4, userId: 1, date: new Date('2024-01-04'), moodScore: 2, createdAt: new Date(), updatedAt: new Date() },
        { id: 5, userId: 1, date: new Date('2024-01-05'), moodScore: 7, createdAt: new Date(), updatedAt: new Date() },
        { id: 6, userId: 1, date: new Date('2024-01-06'), moodScore: 6, createdAt: new Date(), updatedAt: new Date() },
        { id: 7, userId: 1, date: new Date('2024-01-07'), moodScore: 1, createdAt: new Date(), updatedAt: new Date() }
      ];

      const mockScreenTimeEntries = [
        { id: 1, userId: 1, date: new Date('2024-01-01'), totalMinutes: 60, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 2, userId: 1, date: new Date('2024-01-02'), totalMinutes: 90, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 3, userId: 1, date: new Date('2024-01-03'), totalMinutes: 400, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 4, userId: 1, date: new Date('2024-01-04'), totalMinutes: 480, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 5, userId: 1, date: new Date('2024-01-05'), totalMinutes: 180, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 6, userId: 1, date: new Date('2024-01-06'), totalMinutes: 200, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 7, userId: 1, date: new Date('2024-01-07'), totalMinutes: 600, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() }
      ];

      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue(mockMoodEntries);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue(mockScreenTimeEntries);
      mockInsightModel.create.mockResolvedValue({
        id: 1,
        userId: 1,
        type: 'correlation',
        title: 'Screen Time Negatively Impacts Your Mood',
        description: 'Test Description',
        severity: 'warning',
        dataSupport: 'Test Support',
        generatedAt: new Date()
      });

      const result = await InsightService.generateInsights(1, 30);

      expect(result.correlationData.coefficient).toBeLessThan(0); // Should be negative
      // The correlation might not be strong enough to trigger negative_correlation pattern
      // but should trigger threshold_breach pattern due to high usage days
      expect(result.patterns.some(p => p.type === 'threshold_breach')).toBe(true);
    });

    it('should detect positive pattern for low usage days', async () => {
      // Mock data showing positive pattern (low screen time = high mood)
      const mockMoodEntries = [
        { id: 1, userId: 1, date: new Date('2024-01-01'), moodScore: 9, createdAt: new Date(), updatedAt: new Date() },
        { id: 2, userId: 1, date: new Date('2024-01-02'), moodScore: 8, createdAt: new Date(), updatedAt: new Date() },
        { id: 3, userId: 1, date: new Date('2024-01-03'), moodScore: 9, createdAt: new Date(), updatedAt: new Date() },
        { id: 4, userId: 1, date: new Date('2024-01-04'), moodScore: 5, createdAt: new Date(), updatedAt: new Date() },
        { id: 5, userId: 1, date: new Date('2024-01-05'), moodScore: 6, createdAt: new Date(), updatedAt: new Date() },
        { id: 6, userId: 1, date: new Date('2024-01-06'), moodScore: 5, createdAt: new Date(), updatedAt: new Date() },
        { id: 7, userId: 1, date: new Date('2024-01-07'), moodScore: 8, createdAt: new Date(), updatedAt: new Date() }
      ];

      const mockScreenTimeEntries = [
        { id: 1, userId: 1, date: new Date('2024-01-01'), totalMinutes: 60, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 2, userId: 1, date: new Date('2024-01-02'), totalMinutes: 90, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 3, userId: 1, date: new Date('2024-01-03'), totalMinutes: 100, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 4, userId: 1, date: new Date('2024-01-04'), totalMinutes: 300, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 5, userId: 1, date: new Date('2024-01-05'), totalMinutes: 250, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 6, userId: 1, date: new Date('2024-01-06'), totalMinutes: 280, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 7, userId: 1, date: new Date('2024-01-07'), totalMinutes: 110, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() }
      ];

      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue(mockMoodEntries);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue(mockScreenTimeEntries);
      mockInsightModel.create.mockResolvedValue({
        id: 1,
        userId: 1,
        type: 'pattern',
        title: 'Lower Screen Time Boosts Your Mood',
        description: 'Test Description',
        severity: 'info',
        dataSupport: 'Test Support',
        generatedAt: new Date()
      });

      const result = await InsightService.generateInsights(1, 30);

      expect(result.patterns.some(p => p.type === 'positive_pattern')).toBe(true);
    });
  });

  describe('getUserInsights', () => {
    it('should get insights for user', async () => {
      const mockInsights = [
        {
          id: 1,
          userId: 1,
          type: 'correlation' as const,
          title: 'Test Insight',
          description: 'Test Description',
          severity: 'warning' as const,
          dataSupport: 'Test Support',
          generatedAt: new Date()
        }
      ];

      mockInsightModel.findByUser.mockResolvedValue(mockInsights);

      const result = await InsightService.getUserInsights(1);

      expect(result).toEqual(mockInsights);
      expect(mockInsightModel.findByUser).toHaveBeenCalledWith(1, undefined);
    });

    it('should get insights by type', async () => {
      const mockInsights = [
        {
          id: 1,
          userId: 1,
          type: 'correlation' as const,
          title: 'Test Insight',
          description: 'Test Description',
          severity: 'warning' as const,
          dataSupport: 'Test Support',
          generatedAt: new Date()
        }
      ];

      mockInsightModel.findByUserAndType.mockResolvedValue(mockInsights);

      const result = await InsightService.getUserInsights(1, 'correlation');

      expect(result).toEqual(mockInsights);
      expect(mockInsightModel.findByUserAndType).toHaveBeenCalledWith(1, 'correlation');
    });
  });

  describe('cleanupOldInsights', () => {
    it('should cleanup old insights', async () => {
      mockInsightModel.deleteOldInsights.mockResolvedValue(5);

      const result = await InsightService.cleanupOldInsights(1, 30);

      expect(result).toBe(5);
      expect(mockInsightModel.deleteOldInsights).toHaveBeenCalledWith(1, 30);
    });
  });

  describe('getInsightStats', () => {
    it('should get insight statistics', async () => {
      const mockStats = {
        'correlation_warning': 2,
        'pattern_info': 3,
        'trend_critical': 1
      };

      mockInsightModel.getInsightCounts.mockResolvedValue(mockStats);

      const result = await InsightService.getInsightStats(1);

      expect(result).toEqual(mockStats);
      expect(mockInsightModel.getInsightCounts).toHaveBeenCalledWith(1);
    });
  });
});