import axios from 'axios';

// Define AxiosResponse type locally since it's not exported in some versions
interface AxiosResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
  headers: any;
  config: any;
  request?: any;
}
import { 
  ApiResponse, 
  MoodEntry, 
  CreateMoodEntryRequest, 
  UpdateMoodEntryRequest,
  ScreenTimeEntry,
  CreateScreenTimeRequest,
  UpdateScreenTimeRequest,
  PlatformUsage,
  WellnessScore,
  Insight,
  InsightGenerationResult,
  CorrelationAnalysis,
  PatternDetection,
  Recommendation,
  RecommendationGenerationResult,
  TrendAnalysisResult,
  TrendSummary,
  TrendPrediction,
  CorrelationCoefficient,
  LinearRegressionResult
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export class MoodService {
  /**
   * Create a new mood entry
   */
  static async createMoodEntry(entryData: CreateMoodEntryRequest): Promise<MoodEntry> {
    const response: AxiosResponse<ApiResponse<MoodEntry>> = await api.post('/mood', entryData);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to create mood entry');
    }
    
    return response.data.data!;
  }

  /**
   * Get mood entries for the authenticated user
   */
  static async getMoodEntries(params?: {
    page?: number;
    limit?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<MoodEntry[]> {
    const response: AxiosResponse<ApiResponse<MoodEntry[]>> = await api.get('/mood', { params });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get mood entries');
    }
    
    return response.data.data!;
  }

  /**
   * Get mood entry by ID
   */
  static async getMoodEntryById(id: number): Promise<MoodEntry> {
    const response: AxiosResponse<ApiResponse<MoodEntry>> = await api.get(`/mood/${id}`);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get mood entry');
    }
    
    return response.data.data!;
  }

  /**
   * Get mood entry for a specific date
   */
  static async getMoodEntryByDate(date: string): Promise<MoodEntry> {
    const response: AxiosResponse<ApiResponse<MoodEntry>> = await api.get(`/mood/date/${date}`);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get mood entry');
    }
    
    return response.data.data!;
  }

  /**
   * Update a mood entry
   */
  static async updateMoodEntry(id: number, updateData: UpdateMoodEntryRequest): Promise<MoodEntry> {
    const response: AxiosResponse<ApiResponse<MoodEntry>> = await api.put(`/mood/${id}`, updateData);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to update mood entry');
    }
    
    return response.data.data!;
  }

  /**
   * Delete a mood entry
   */
  static async deleteMoodEntry(id: number): Promise<void> {
    const response: AxiosResponse<ApiResponse> = await api.delete(`/mood/${id}`);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to delete mood entry');
    }
  }

  /**
   * Get mood statistics
   */
  static async getMoodStats(days?: number): Promise<{ averageMood: number; period: string }> {
    const params = days ? { days } : {};
    const response: AxiosResponse<ApiResponse<{ averageMood: number; period: string }>> = 
      await api.get('/mood/stats', { params });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get mood statistics');
    }
    
    return response.data.data!;
  }
}

export class ScreenTimeService {
  /**
   * Create a new screen time entry
   */
  static async createScreenTimeEntry(entryData: CreateScreenTimeRequest): Promise<ScreenTimeEntry> {
    const response: AxiosResponse<ApiResponse<ScreenTimeEntry>> = await api.post('/screentime', entryData);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to create screen time entry');
    }
    
    return response.data.data!;
  }

  /**
   * Get screen time entries for the authenticated user
   */
  static async getScreenTimeEntries(params?: {
    page?: number;
    limit?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<ScreenTimeEntry[]> {
    const response: AxiosResponse<ApiResponse<ScreenTimeEntry[]>> = await api.get('/screentime', { params });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get screen time entries');
    }
    
    return response.data.data!;
  }

  /**
   * Get screen time entry by ID
   */
  static async getScreenTimeEntryById(id: number): Promise<ScreenTimeEntry> {
    const response: AxiosResponse<ApiResponse<ScreenTimeEntry>> = await api.get(`/screentime/${id}`);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get screen time entry');
    }
    
    return response.data.data!;
  }

  /**
   * Get screen time entry for a specific date
   */
  static async getScreenTimeEntryByDate(date: string): Promise<ScreenTimeEntry> {
    const response: AxiosResponse<ApiResponse<ScreenTimeEntry>> = await api.get(`/screentime/date/${date}`);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get screen time entry');
    }
    
    return response.data.data!;
  }

  /**
   * Update a screen time entry
   */
  static async updateScreenTimeEntry(id: number, updateData: UpdateScreenTimeRequest): Promise<ScreenTimeEntry> {
    const response: AxiosResponse<ApiResponse<ScreenTimeEntry>> = await api.put(`/screentime/${id}`, updateData);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to update screen time entry');
    }
    
    return response.data.data!;
  }

  /**
   * Delete a screen time entry
   */
  static async deleteScreenTimeEntry(id: number): Promise<void> {
    const response: AxiosResponse<ApiResponse> = await api.delete(`/screentime/${id}`);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to delete screen time entry');
    }
  }

  /**
   * Get screen time statistics
   */
  static async getScreenTimeStats(days?: number): Promise<{ 
    averageScreenTime: number; 
    totalScreenTime: number; 
    period: string 
  }> {
    const params = days ? { days } : {};
    const response: AxiosResponse<ApiResponse<{ 
      averageScreenTime: number; 
      totalScreenTime: number; 
      period: string 
    }>> = await api.get('/screentime/stats', { params });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get screen time statistics');
    }
    
    return response.data.data!;
  }

  /**
   * Get platform breakdown statistics
   */
  static async getPlatformBreakdown(days?: number): Promise<{ 
    platformBreakdown: PlatformUsage[]; 
    period: string 
  }> {
    const params = days ? { days } : {};
    const response: AxiosResponse<ApiResponse<{ 
      platformBreakdown: PlatformUsage[]; 
      period: string 
    }>> = await api.get('/screentime/platform-breakdown', { params });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get platform breakdown');
    }
    
    return response.data.data!;
  }
}

export class WellnessService {
  /**
   * Get wellness score for the authenticated user
   */
  static async getWellnessScore(): Promise<WellnessScore> {
    const response: AxiosResponse<ApiResponse<WellnessScore>> = await api.get('/wellness/score');
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get wellness score');
    }
    
    return response.data.data!;
  }
}

export class InsightService {
  /**
   * Generate new insights for the authenticated user
   */
  static async generateInsights(days: number = 30): Promise<InsightGenerationResult> {
    const response: AxiosResponse<ApiResponse<InsightGenerationResult>> = 
      await api.post('/insights/generate', {}, { params: { days } });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to generate insights');
    }
    
    return response.data.data!;
  }

  /**
   * Get existing insights for the authenticated user
   */
  static async getInsights(params?: {
    type?: 'pattern' | 'correlation' | 'trend';
    limit?: number;
  }): Promise<Insight[]> {
    const response: AxiosResponse<ApiResponse<Insight[]>> = await api.get('/insights', { params });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get insights');
    }
    
    return response.data.data!;
  }

  /**
   * Get correlation analysis for the authenticated user
   */
  static async getCorrelationAnalysis(days: number = 30): Promise<{
    correlation: CorrelationAnalysis;
    patterns: PatternDetection[];
  }> {
    const response: AxiosResponse<ApiResponse<{
      correlation: CorrelationAnalysis;
      patterns: PatternDetection[];
    }>> = await api.get('/insights/correlation', { params: { days } });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get correlation analysis');
    }
    
    return response.data.data!;
  }

  /**
   * Get insight statistics for the authenticated user
   */
  static async getInsightStats(): Promise<{ [key: string]: number }> {
    const response: AxiosResponse<ApiResponse<{ [key: string]: number }>> = 
      await api.get('/insights/stats');
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get insight statistics');
    }
    
    return response.data.data!;
  }

  /**
   * Clean up old insights
   */
  static async cleanupInsights(days: number = 30): Promise<{ deletedCount: number }> {
    const response: AxiosResponse<ApiResponse<{ deletedCount: number }>> = 
      await api.delete('/insights/cleanup', { params: { days } });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to cleanup insights');
    }
    
    return response.data.data!;
  }
}

export class RecommendationService {
  /**
   * Generate new recommendations for the authenticated user
   */
  static async generateRecommendations(days: number = 30): Promise<RecommendationGenerationResult> {
    const response: AxiosResponse<ApiResponse<RecommendationGenerationResult>> = 
      await api.post('/recommendations/generate', {}, { params: { days } });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to generate recommendations');
    }
    
    return response.data.data!;
  }

  /**
   * Get existing recommendations for the authenticated user
   */
  static async getRecommendations(params?: {
    category?: 'usage_reduction' | 'timing' | 'behavior_change';
    limit?: number;
  }): Promise<Recommendation[]> {
    const response: AxiosResponse<ApiResponse<Recommendation[]>> = await api.get('/recommendations', { params });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get recommendations');
    }
    
    return response.data.data!;
  }

  /**
   * Get top priority recommendations for the authenticated user
   */
  static async getTopRecommendations(limit: number = 5): Promise<Recommendation[]> {
    const response: AxiosResponse<ApiResponse<Recommendation[]>> = 
      await api.get('/recommendations/top', { params: { limit } });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get top recommendations');
    }
    
    return response.data.data!;
  }

  /**
   * Update recommendation priority
   */
  static async updateRecommendationPriority(id: number, priority: number): Promise<Recommendation> {
    const response: AxiosResponse<ApiResponse<Recommendation>> = 
      await api.put(`/recommendations/${id}/priority`, { priority });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to update recommendation priority');
    }
    
    return response.data.data!;
  }

  /**
   * Delete a recommendation
   */
  static async deleteRecommendation(id: number): Promise<void> {
    const response: AxiosResponse<ApiResponse> = await api.delete(`/recommendations/${id}`);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to delete recommendation');
    }
  }

  /**
   * Get recommendation statistics for the authenticated user
   */
  static async getRecommendationStats(): Promise<{ [key: string]: number }> {
    const response: AxiosResponse<ApiResponse<{ [key: string]: number }>> = 
      await api.get('/recommendations/stats');
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get recommendation statistics');
    }
    
    return response.data.data!;
  }

  /**
   * Clean up old recommendations
   */
  static async cleanupRecommendations(days: number = 30): Promise<{ deletedCount: number }> {
    const response: AxiosResponse<ApiResponse<{ deletedCount: number }>> = 
      await api.delete('/recommendations/cleanup', { params: { days } });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to cleanup recommendations');
    }
    
    return response.data.data!;
  }
}

export class TrendAnalysisService {
  /**
   * Get comprehensive trend analysis for the authenticated user
   */
  static async getTrendAnalysis(days: number = 30): Promise<TrendAnalysisResult> {
    const response: AxiosResponse<ApiResponse<TrendAnalysisResult>> = 
      await api.get('/trends/analysis', { params: { days } });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get trend analysis');
    }
    
    return response.data.data!;
  }

  /**
   * Get trend summary for dashboard display
   */
  static async getTrendSummary(): Promise<TrendSummary> {
    const response: AxiosResponse<ApiResponse<TrendSummary>> = 
      await api.get('/trends/summary');
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get trend summary');
    }
    
    return response.data.data!;
  }

  /**
   * Get mood predictions for the next few days
   */
  static async getMoodPredictions(days: number = 30): Promise<{
    predictions: TrendPrediction[];
    dataQuality: {
      completeness: number;
      consistency: number;
      recency: number;
    };
    basedOnRegression: LinearRegressionResult;
  }> {
    const response: AxiosResponse<ApiResponse<{
      predictions: TrendPrediction[];
      dataQuality: {
        completeness: number;
        consistency: number;
        recency: number;
      };
      basedOnRegression: LinearRegressionResult;
    }>> = await api.get('/trends/predictions', { params: { days } });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get mood predictions');
    }
    
    return response.data.data!;
  }

  /**
   * Get correlation coefficient analysis
   */
  static async getCorrelationCoefficient(days: number = 30): Promise<{
    correlationCoefficient: CorrelationCoefficient;
    dataQuality: {
      completeness: number;
      consistency: number;
      recency: number;
    };
  }> {
    const response: AxiosResponse<ApiResponse<{
      correlationCoefficient: CorrelationCoefficient;
      dataQuality: {
        completeness: number;
        consistency: number;
        recency: number;
      };
    }>> = await api.get('/trends/correlation', { params: { days } });
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get correlation coefficient');
    }
    
    return response.data.data!;
  }
}

export class BackupService {
  /**
   * Create a new backup for the authenticated user
   */
  static async createBackup(): Promise<{ backupId: string; timestamp: string }> {
    const response: AxiosResponse<ApiResponse<{ backupId: string; timestamp: string }>> = 
      await api.post('/backup');
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to create backup');
    }
    
    return response.data.data!;
  }

  /**
   * List available backups for the authenticated user
   */
  static async listBackups(): Promise<{
    backups: Array<{
      version: string;
      timestamp: string;
      userId: number;
      dataTypes: string[];
      checksum: string;
    }>;
    count: number;
  }> {
    const response: AxiosResponse<ApiResponse<{
      backups: Array<{
        version: string;
        timestamp: string;
        userId: number;
        dataTypes: string[];
        checksum: string;
      }>;
      count: number;
    }>> = await api.get('/backup');
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to list backups');
    }
    
    return response.data.data!;
  }

  /**
   * Restore data from a backup
   */
  static async restoreBackup(backupId: string): Promise<{
    restoredRecords: {
      moodEntries: number;
      screenTimeEntries: number;
      insights: number;
      recommendations: number;
    };
  }> {
    const response: AxiosResponse<ApiResponse<{
      restoredRecords: {
        moodEntries: number;
        screenTimeEntries: number;
        insights: number;
        recommendations: number;
      };
    }>> = await api.post(`/backup/${backupId}/restore`);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to restore backup');
    }
    
    return response.data.data!;
  }
}

export class DataExportService {
  /**
   * Get available export options
   */
  static async getExportOptions(): Promise<{
    formats: string[];
    dataTypes: string[];
    features: {
      encryption: boolean;
      anonymization: boolean;
      dateRangeFiltering: boolean;
      personalInfoControl: boolean;
    };
  }> {
    const response: AxiosResponse<ApiResponse<{
      formats: string[];
      dataTypes: string[];
      features: {
        encryption: boolean;
        anonymization: boolean;
        dateRangeFiltering: boolean;
        personalInfoControl: boolean;
      };
    }>> = await api.get('/export/options');
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get export options');
    }
    
    return response.data.data!;
  }

  /**
   * Export user data with specified options
   */
  static async exportData(options: {
    format: 'json' | 'csv';
    includePersonalInfo: boolean;
    dateRange?: {
      startDate: string;
      endDate: string;
    };
    dataTypes: ('mood' | 'screentime' | 'insights' | 'recommendations')[];
    encrypt: boolean;
  }): Promise<{
    exportId: string;
    data: string;
    filename: string;
    metadata: {
      exportId: string;
      userId: number;
      timestamp: string;
      format: string;
      dataTypes: string[];
      recordCounts: {
        moodEntries: number;
        screenTimeEntries: number;
        insights: number;
        recommendations: number;
      };
      encrypted: boolean;
    };
  }> {
    const response: AxiosResponse<ApiResponse<{
      exportId: string;
      data: string;
      filename: string;
      metadata: {
        exportId: string;
        userId: number;
        timestamp: string;
        format: string;
        dataTypes: string[];
        recordCounts: {
          moodEntries: number;
          screenTimeEntries: number;
          insights: number;
          recommendations: number;
        };
        encrypted: boolean;
      };
    }>> = await api.post('/export/data', options);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to export data');
    }
    
    return response.data.data!;
  }

  /**
   * Export anonymized user data
   */
  static async exportAnonymizedData(options: {
    format: 'json' | 'csv';
    dateRange?: {
      startDate: string;
      endDate: string;
    };
    dataTypes: ('mood' | 'screentime' | 'insights' | 'recommendations')[];
    encrypt: boolean;
  }): Promise<{
    exportId: string;
    data: string;
    filename: string;
    metadata: any;
  }> {
    const response: AxiosResponse<ApiResponse<{
      exportId: string;
      data: string;
      filename: string;
      metadata: any;
    }>> = await api.post('/export/anonymized', options);
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to export anonymized data');
    }
    
    return response.data.data!;
  }

  /**
   * Export data for research purposes (heavily anonymized)
   */
  static async exportForResearch(): Promise<{
    exportId: string;
    data: string;
    filename: string;
    metadata: any;
    notice: string;
  }> {
    const response: AxiosResponse<ApiResponse<{
      exportId: string;
      data: string;
      filename: string;
      metadata: any;
      notice: string;
    }>> = await api.post('/export/research');
    
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to export research data');
    }
    
    return response.data.data!;
  }
}

export { api };
export default api;