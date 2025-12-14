import { RecommendationService } from './RecommendationService';
import { MoodEntryModel } from '../models/MoodEntry';
import { ScreenTimeEntryModel } from '../models/ScreenTimeEntry';
import { RecommendationModel } from '../models/Recommendation';

// Mock the models
jest.mock('../models/MoodEntry');
jest.mock('../models/ScreenTimeEntry');
jest.mock('../models/Recommendation');

const mockMoodEntryModel = MoodEntryModel as jest.Mocked<typeof MoodEntryModel>;
const mockScreenTimeEntryModel = ScreenTimeEntryModel as jest.Mocked<typeof ScreenTimeEntryModel>;
const mockRecommendationModel = RecommendationModel as jest.Mocked<typeof RecommendationModel>;

describe('RecommendationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateRecommendations', () => {
    it('should return empty recommendations when insufficient data', async () => {
      // Mock insufficient data
      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue([]);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue([]);

      const result = await RecommendationService.generateRecommendations(1, 30);

      expect(result.recommendations).toEqual([]);
      expect(result.totalGenerated).toBe(0);
      expect(result.priorityDistribution).toEqual({});
    });

    it('should generate recommendations with sufficient data', async () => {
      // Mock sufficient data
      const mockMoodEntries = Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        userId: 1,
        date: new Date(Date.now() - i * 24 * 60 * 60 * 1000),
        moodScore: 5 + Math.random() * 3, // Random mood between 5-8
        createdAt: new Date(),
        updatedAt: new Date()
      }));

      const mockScreenTimeEntries = Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        userId: 1,
        date: new Date(Date.now() - i * 24 * 60 * 60 * 1000),
        totalMinutes: 300 + Math.random() * 200, // Random screen time between 300-500 minutes
        platformBreakdown: [],
        createdAt: new Date(),
        updatedAt: new Date()
      }));

      const mockRecommendation = {
        id: 1,
        userId: 1,
        category: 'usage_reduction' as const,
        title: 'Test Recommendation',
        description: 'Test Description',
        targetMetric: 'Test Target',
        expectedImpact: 'Test Impact',
        priority: 5,
        generatedAt: new Date()
      };

      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue(mockMoodEntries);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue(mockScreenTimeEntries);
      mockRecommendationModel.create.mockResolvedValue(mockRecommendation);

      const result = await RecommendationService.generateRecommendations(1, 30);

      expect(result.recommendations.length).toBeGreaterThan(0);
      expect(result.totalGenerated).toBeGreaterThan(0);
      expect(mockRecommendationModel.create).toHaveBeenCalled();
    });
  });

  describe('getUserRecommendations', () => {
    it('should get user recommendations without category filter', async () => {
      const mockRecommendations = [
        {
          id: 1,
          userId: 1,
          category: 'usage_reduction' as const,
          title: 'Test Recommendation',
          description: 'Test Description',
          targetMetric: 'Test Target',
          expectedImpact: 'Test Impact',
          priority: 5,
          generatedAt: new Date()
        }
      ];

      mockRecommendationModel.findByUser.mockResolvedValue(mockRecommendations);

      const result = await RecommendationService.getUserRecommendations(1);

      expect(result).toEqual(mockRecommendations);
      expect(mockRecommendationModel.findByUser).toHaveBeenCalledWith(1, undefined);
    });

    it('should get user recommendations with category filter', async () => {
      const mockRecommendations = [
        {
          id: 1,
          userId: 1,
          category: 'usage_reduction' as const,
          title: 'Test Recommendation',
          description: 'Test Description',
          targetMetric: 'Test Target',
          expectedImpact: 'Test Impact',
          priority: 5,
          generatedAt: new Date()
        }
      ];

      mockRecommendationModel.findByUserAndCategory.mockResolvedValue(mockRecommendations);

      const result = await RecommendationService.getUserRecommendations(1, 'usage_reduction');

      expect(result).toEqual(mockRecommendations);
      expect(mockRecommendationModel.findByUserAndCategory).toHaveBeenCalledWith(1, 'usage_reduction');
    });
  });

  describe('getTopRecommendations', () => {
    it('should get top priority recommendations', async () => {
      const mockRecommendations = [
        {
          id: 1,
          userId: 1,
          category: 'usage_reduction' as const,
          title: 'High Priority Recommendation',
          description: 'Test Description',
          targetMetric: 'Test Target',
          expectedImpact: 'Test Impact',
          priority: 8,
          generatedAt: new Date()
        }
      ];

      mockRecommendationModel.findTopPriority.mockResolvedValue(mockRecommendations);

      const result = await RecommendationService.getTopRecommendations(1, 5);

      expect(result).toEqual(mockRecommendations);
      expect(mockRecommendationModel.findTopPriority).toHaveBeenCalledWith(1, 5);
    });
  });

  describe('updateRecommendationPriority', () => {
    it('should update recommendation priority', async () => {
      const mockRecommendation = {
        id: 1,
        userId: 1,
        category: 'usage_reduction' as const,
        title: 'Test Recommendation',
        description: 'Test Description',
        targetMetric: 'Test Target',
        expectedImpact: 'Test Impact',
        priority: 8,
        generatedAt: new Date()
      };

      mockRecommendationModel.updatePriority.mockResolvedValue(mockRecommendation);

      const result = await RecommendationService.updateRecommendationPriority(1, 8);

      expect(result).toEqual(mockRecommendation);
      expect(mockRecommendationModel.updatePriority).toHaveBeenCalledWith(1, 8);
    });

    it('should throw error for invalid priority', async () => {
      await expect(RecommendationService.updateRecommendationPriority(1, 11))
        .rejects.toThrow('Priority must be between 1 and 10');

      await expect(RecommendationService.updateRecommendationPriority(1, 0))
        .rejects.toThrow('Priority must be between 1 and 10');
    });
  });

  describe('getRecommendationStats', () => {
    it('should get recommendation statistics', async () => {
      const mockStats = {
        usage_reduction: 3,
        timing: 2,
        behavior_change: 1
      };

      mockRecommendationModel.getCategoryCounts.mockResolvedValue(mockStats);

      const result = await RecommendationService.getRecommendationStats(1);

      expect(result).toEqual(mockStats);
      expect(mockRecommendationModel.getCategoryCounts).toHaveBeenCalledWith(1);
    });
  });

  describe('cleanupOldRecommendations', () => {
    it('should cleanup old recommendations', async () => {
      mockRecommendationModel.deleteOldRecommendations.mockResolvedValue(5);

      const result = await RecommendationService.cleanupOldRecommendations(1, 30);

      expect(result).toBe(5);
      expect(mockRecommendationModel.deleteOldRecommendations).toHaveBeenCalledWith(1, 30);
    });
  });
});