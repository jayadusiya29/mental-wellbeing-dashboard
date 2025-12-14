import { TrendAnalysisService } from './TrendAnalysisService';
import { MoodEntryModel } from '../models/MoodEntry';
import { ScreenTimeEntryModel } from '../models/ScreenTimeEntry';

// Mock the models
jest.mock('../models/MoodEntry');
jest.mock('../models/ScreenTimeEntry');

const mockMoodEntryModel = MoodEntryModel as jest.Mocked<typeof MoodEntryModel>;
const mockScreenTimeEntryModel = ScreenTimeEntryModel as jest.Mocked<typeof ScreenTimeEntryModel>;

describe('TrendAnalysisService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('analyzeTrends', () => {
    it('should return empty analysis when insufficient data', async () => {
      // Mock insufficient data
      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue([]);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue([]);

      const result = await TrendAnalysisService.analyzeTrends(1, 30);

      expect(result.correlationCoefficient.coefficient).toBe(0);
      expect(result.correlationCoefficient.significance).toBe('low');
      expect(result.predictions).toHaveLength(0);
      expect(result.dataQuality.completeness).toBe(0);
    });

    it('should calculate correlation coefficient correctly', async () => {
      // Mock data with clear negative correlation
      const mockMoodEntries = [
        { id: 1, userId: 1, date: new Date('2024-01-01'), moodScore: 8, createdAt: new Date(), updatedAt: new Date() },
        { id: 2, userId: 1, date: new Date('2024-01-02'), moodScore: 6, createdAt: new Date(), updatedAt: new Date() },
        { id: 3, userId: 1, date: new Date('2024-01-03'), moodScore: 4, createdAt: new Date(), updatedAt: new Date() },
        { id: 4, userId: 1, date: new Date('2024-01-04'), moodScore: 2, createdAt: new Date(), updatedAt: new Date() },
      ];

      const mockScreenTimeEntries = [
        { id: 1, userId: 1, date: new Date('2024-01-01'), totalMinutes: 120, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 2, userId: 1, date: new Date('2024-01-02'), totalMinutes: 180, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 3, userId: 1, date: new Date('2024-01-03'), totalMinutes: 240, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 4, userId: 1, date: new Date('2024-01-04'), totalMinutes: 300, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
      ];

      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue(mockMoodEntries);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue(mockScreenTimeEntries);

      const result = await TrendAnalysisService.analyzeTrends(1, 30);

      expect(result.correlationCoefficient.coefficient).toBeLessThan(0);
      expect(result.correlationCoefficient.dataPoints).toBe(4);
      expect(result.dataQuality.completeness).toBeGreaterThan(0);
    });

    it('should generate predictions when sufficient data available', async () => {
      // Mock sufficient data for predictions
      const mockMoodEntries = Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        userId: 1,
        date: new Date(`2024-01-${String(i + 1).padStart(2, '0')}`),
        moodScore: 7 + Math.sin(i * 0.5), // Some variation
        createdAt: new Date(),
        updatedAt: new Date()
      }));

      const mockScreenTimeEntries = Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        userId: 1,
        date: new Date(`2024-01-${String(i + 1).padStart(2, '0')}`),
        totalMinutes: 180 + i * 10,
        platformBreakdown: [],
        createdAt: new Date(),
        updatedAt: new Date()
      }));

      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue(mockMoodEntries);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue(mockScreenTimeEntries);

      const result = await TrendAnalysisService.analyzeTrends(1, 30);

      expect(result.predictions.length).toBeGreaterThan(0);
      expect(result.predictions.length).toBeLessThanOrEqual(7); // Max 7 days prediction
      
      // Check prediction structure
      result.predictions.forEach(prediction => {
        expect(prediction.predictedMood).toBeGreaterThanOrEqual(1);
        expect(prediction.predictedMood).toBeLessThanOrEqual(10);
        expect(prediction.confidenceLevel).toBeGreaterThanOrEqual(0);
        expect(prediction.confidenceLevel).toBeLessThanOrEqual(1);
        expect(['low', 'medium', 'high']).toContain(prediction.reliability);
      });
    });

    it('should calculate linear regression correctly', async () => {
      // Mock data with clear upward trend
      const mockMoodEntries = Array.from({ length: 7 }, (_, i) => ({
        id: i + 1,
        userId: 1,
        date: new Date(`2024-01-${String(i + 1).padStart(2, '0')}`),
        moodScore: 3 + i, // Clear upward trend
        createdAt: new Date(),
        updatedAt: new Date()
      }));

      const mockScreenTimeEntries = Array.from({ length: 7 }, (_, i) => ({
        id: i + 1,
        userId: 1,
        date: new Date(`2024-01-${String(i + 1).padStart(2, '0')}`),
        totalMinutes: 300 - i * 20, // Clear downward trend
        platformBreakdown: [],
        createdAt: new Date(),
        updatedAt: new Date()
      }));

      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue(mockMoodEntries);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue(mockScreenTimeEntries);

      const result = await TrendAnalysisService.analyzeTrends(1, 30);

      // Mood should have positive slope (improving trend)
      expect(result.moodTrendRegression.slope).toBeGreaterThan(0);
      expect(result.moodTrendRegression.rSquared).toBeGreaterThan(0.8); // Should be high R²
      
      // Screen time should have negative slope (decreasing trend)
      expect(result.screenTimeTrendRegression.slope).toBeLessThan(0);
      expect(result.screenTimeTrendRegression.rSquared).toBeGreaterThan(0.8);
    });
  });

  describe('getTrendSummary', () => {
    it('should return trend summary with correct format', async () => {
      // Mock basic data
      const mockMoodEntries = [
        { id: 1, userId: 1, date: new Date('2024-01-01'), moodScore: 7, createdAt: new Date(), updatedAt: new Date() },
        { id: 2, userId: 1, date: new Date('2024-01-02'), moodScore: 8, createdAt: new Date(), updatedAt: new Date() },
      ];

      const mockScreenTimeEntries = [
        { id: 1, userId: 1, date: new Date('2024-01-01'), totalMinutes: 180, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
        { id: 2, userId: 1, date: new Date('2024-01-02'), totalMinutes: 160, platformBreakdown: [], createdAt: new Date(), updatedAt: new Date() },
      ];

      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue(mockMoodEntries);
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue(mockScreenTimeEntries);

      const result = await TrendAnalysisService.getTrendSummary(1);

      expect(['improving', 'stable', 'declining']).toContain(result.overallTrend);
      expect(['weak', 'moderate', 'strong']).toContain(result.correlationStrength);
      expect(['low', 'medium', 'high']).toContain(result.predictionReliability);
      
      if (result.nextDayPrediction !== undefined) {
        expect(result.nextDayPrediction).toBeGreaterThanOrEqual(1);
        expect(result.nextDayPrediction).toBeLessThanOrEqual(10);
      }
    });

    it('should handle errors gracefully', async () => {
      // Mock error
      mockMoodEntryModel.findByUserInDateRange.mockRejectedValue(new Error('Database error'));
      mockScreenTimeEntryModel.findByUserInDateRange.mockRejectedValue(new Error('Database error'));

      const result = await TrendAnalysisService.getTrendSummary(1);

      // Should return default values on error
      expect(result.overallTrend).toBe('stable');
      expect(result.correlationStrength).toBe('weak');
      expect(result.predictionReliability).toBe('low');
      expect(result.nextDayPrediction).toBeUndefined();
    });
  });
});