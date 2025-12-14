import { MoodEntryModel } from '../models/MoodEntry';
import { ScreenTimeEntryModel } from '../models/ScreenTimeEntry';
import { InsightModel, CreateInsightRequest } from '../models/Insight';
import { MoodEntry, ScreenTimeEntry, Insight, CorrelationData } from '../models/types';

export interface CorrelationAnalysis {
  coefficient: number;
  significance: 'low' | 'medium' | 'high';
  dataPoints: number;
  pValue?: number;
}

export interface PatternDetection {
  type: 'negative_correlation' | 'threshold_breach' | 'trend_decline' | 'positive_pattern';
  strength: number;
  description: string;
  dataSupport: string;
}

export interface InsightGenerationResult {
  insights: Insight[];
  correlationData: CorrelationAnalysis;
  patterns: PatternDetection[];
}

export class InsightService {
  private static readonly MIN_DATA_POINTS = 7; // Minimum 7 days of data
  private static readonly HIGH_USAGE_THRESHOLD = 240; // 4 hours in minutes
  private static readonly CORRELATION_THRESHOLDS = {
    low: 0.3,
    medium: 0.5,
    high: 0.7
  };

  /**
   * Generate insights for a user based on their mood and screen time data
   */
  static async generateInsights(userId: number, days: number = 30): Promise<InsightGenerationResult> {
    // Get user data for the specified period
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    const moodEntries = await MoodEntryModel.findByUserInDateRange(
      userId,
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );

    const screenTimeEntries = await ScreenTimeEntryModel.findByUserInDateRange(
      userId,
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );

    // Check if we have sufficient data
    if (moodEntries.length < this.MIN_DATA_POINTS || screenTimeEntries.length < this.MIN_DATA_POINTS) {
      return {
        insights: [],
        correlationData: {
          coefficient: 0,
          significance: 'low',
          dataPoints: Math.min(moodEntries.length, screenTimeEntries.length)
        },
        patterns: []
      };
    }

    // Perform correlation analysis
    const correlationData = this.calculateCorrelation(moodEntries, screenTimeEntries);

    // Detect patterns
    const patterns = this.detectPatterns(moodEntries, screenTimeEntries, correlationData);

    // Generate insights based on patterns
    const insights = await this.generateInsightsFromPatterns(userId, patterns, correlationData);

    return {
      insights,
      correlationData,
      patterns
    };
  }

  /**
   * Calculate correlation between mood scores and screen time
   */
  private static calculateCorrelation(moodEntries: MoodEntry[], screenTimeEntries: ScreenTimeEntry[]): CorrelationAnalysis {
    // Create aligned data pairs (same dates)
    const dataPairs: Array<{ mood: number; screenTime: number; date: string }> = [];
    
    const moodMap = new Map<string, number>();
    moodEntries.forEach(entry => {
      const dateStr = new Date(entry.date).toISOString().split('T')[0];
      moodMap.set(dateStr, entry.moodScore);
    });

    const screenTimeMap = new Map<string, number>();
    screenTimeEntries.forEach(entry => {
      const dateStr = new Date(entry.date).toISOString().split('T')[0];
      screenTimeMap.set(dateStr, entry.totalMinutes);
    });

    // Find common dates
    for (const [date, mood] of moodMap) {
      if (screenTimeMap.has(date)) {
        dataPairs.push({
          mood,
          screenTime: screenTimeMap.get(date)!,
          date
        });
      }
    }

    if (dataPairs.length < 3) {
      return {
        coefficient: 0,
        significance: 'low',
        dataPoints: dataPairs.length
      };
    }

    // Calculate Pearson correlation coefficient
    const n = dataPairs.length;
    const sumMood = dataPairs.reduce((sum, pair) => sum + pair.mood, 0);
    const sumScreenTime = dataPairs.reduce((sum, pair) => sum + pair.screenTime, 0);
    const sumMoodSquared = dataPairs.reduce((sum, pair) => sum + pair.mood * pair.mood, 0);
    const sumScreenTimeSquared = dataPairs.reduce((sum, pair) => sum + pair.screenTime * pair.screenTime, 0);
    const sumMoodScreenTime = dataPairs.reduce((sum, pair) => sum + pair.mood * pair.screenTime, 0);

    const numerator = n * sumMoodScreenTime - sumMood * sumScreenTime;
    const denominator = Math.sqrt(
      (n * sumMoodSquared - sumMood * sumMood) * 
      (n * sumScreenTimeSquared - sumScreenTime * sumScreenTime)
    );

    const coefficient = denominator === 0 ? 0 : numerator / denominator;

    // Determine significance based on coefficient strength and sample size
    let significance: 'low' | 'medium' | 'high' = 'low';
    const absCoeff = Math.abs(coefficient);
    
    if (absCoeff >= this.CORRELATION_THRESHOLDS.high && n >= 14) {
      significance = 'high';
    } else if (absCoeff >= this.CORRELATION_THRESHOLDS.medium && n >= 10) {
      significance = 'medium';
    }

    return {
      coefficient,
      significance,
      dataPoints: n
    };
  }

  /**
   * Detect patterns in the data
   */
  private static detectPatterns(
    moodEntries: MoodEntry[], 
    screenTimeEntries: ScreenTimeEntry[], 
    correlationData: CorrelationAnalysis
  ): PatternDetection[] {
    const patterns: PatternDetection[] = [];

    // Pattern 1: Negative correlation between mood and screen time
    if (correlationData.coefficient < -this.CORRELATION_THRESHOLDS.low && correlationData.significance !== 'low') {
      patterns.push({
        type: 'negative_correlation',
        strength: Math.abs(correlationData.coefficient),
        description: `Strong negative correlation detected between mood and screen time (r=${correlationData.coefficient.toFixed(3)})`,
        dataSupport: `Based on ${correlationData.dataPoints} days of data showing consistent pattern`
      });
    }

    // Pattern 2: High usage threshold breaches
    const highUsageDays = screenTimeEntries.filter(entry => entry.totalMinutes > this.HIGH_USAGE_THRESHOLD);
    if (highUsageDays.length > 0) {
      const avgMoodOnHighUsageDays = this.calculateAverageMoodForDates(
        moodEntries,
        highUsageDays.map(entry => new Date(entry.date).toISOString().split('T')[0])
      );
      
      const avgMoodOverall = moodEntries.reduce((sum, entry) => sum + entry.moodScore, 0) / moodEntries.length;
      
      if (avgMoodOnHighUsageDays < avgMoodOverall - 0.5) {
        patterns.push({
          type: 'threshold_breach',
          strength: (avgMoodOverall - avgMoodOnHighUsageDays) / avgMoodOverall,
          description: `High screen time usage (>${this.HIGH_USAGE_THRESHOLD} minutes) correlates with lower mood`,
          dataSupport: `${highUsageDays.length} days with high usage showed average mood of ${avgMoodOnHighUsageDays.toFixed(1)} vs overall average of ${avgMoodOverall.toFixed(1)}`
        });
      }
    }

    // Pattern 3: Declining mood trend
    const recentMoodTrend = this.calculateTrend(moodEntries.slice(-7)); // Last 7 days
    if (recentMoodTrend < -0.1) {
      patterns.push({
        type: 'trend_decline',
        strength: Math.abs(recentMoodTrend),
        description: 'Declining mood trend detected in recent days',
        dataSupport: `Mood trend slope: ${recentMoodTrend.toFixed(3)} over the last 7 days`
      });
    }

    // Pattern 4: Positive patterns (low usage with high mood)
    const lowUsageDays = screenTimeEntries.filter(entry => entry.totalMinutes < 120); // Less than 2 hours
    if (lowUsageDays.length >= 3) {
      const avgMoodOnLowUsageDays = this.calculateAverageMoodForDates(
        moodEntries,
        lowUsageDays.map(entry => new Date(entry.date).toISOString().split('T')[0])
      );
      
      const avgMoodOverall = moodEntries.reduce((sum, entry) => sum + entry.moodScore, 0) / moodEntries.length;
      
      if (avgMoodOnLowUsageDays > avgMoodOverall + 0.5) {
        patterns.push({
          type: 'positive_pattern',
          strength: (avgMoodOnLowUsageDays - avgMoodOverall) / avgMoodOverall,
          description: 'Lower screen time usage correlates with better mood',
          dataSupport: `${lowUsageDays.length} days with low usage (<2 hours) showed average mood of ${avgMoodOnLowUsageDays.toFixed(1)} vs overall average of ${avgMoodOverall.toFixed(1)}`
        });
      }
    }

    return patterns;
  }

  /**
   * Generate insights from detected patterns
   */
  private static async generateInsightsFromPatterns(
    userId: number, 
    patterns: PatternDetection[], 
    correlationData: CorrelationAnalysis
  ): Promise<Insight[]> {
    const insights: Insight[] = [];

    // Sort patterns by strength for prioritization
    const sortedPatterns = patterns.sort((a, b) => b.strength - a.strength);

    for (const pattern of sortedPatterns) {
      let insightData: CreateInsightRequest;

      switch (pattern.type) {
        case 'negative_correlation':
          insightData = {
            type: 'correlation',
            title: 'Screen Time Negatively Impacts Your Mood',
            description: `Your data shows a significant negative relationship between screen time and mood. When you spend more time on social media, your mood tends to be lower. ${pattern.description}`,
            severity: correlationData.significance === 'high' ? 'critical' : 'warning',
            dataSupport: pattern.dataSupport
          };
          break;

        case 'threshold_breach':
          insightData = {
            type: 'pattern',
            title: 'High Usage Days Correlate with Lower Mood',
            description: `Days when you exceed 4 hours of screen time show consistently lower mood scores. Consider setting daily limits to maintain better emotional well-being.`,
            severity: 'warning',
            dataSupport: pattern.dataSupport
          };
          break;

        case 'trend_decline':
          insightData = {
            type: 'trend',
            title: 'Recent Mood Decline Detected',
            description: `Your mood has been trending downward over the past week. This may be related to recent changes in your screen time habits or other factors.`,
            severity: 'critical',
            dataSupport: pattern.dataSupport
          };
          break;

        case 'positive_pattern':
          insightData = {
            type: 'pattern',
            title: 'Lower Screen Time Boosts Your Mood',
            description: `Great news! Your data shows that days with less screen time (under 2 hours) are associated with significantly better mood. Keep up the good work!`,
            severity: 'info',
            dataSupport: pattern.dataSupport
          };
          break;

        default:
          continue;
      }

      try {
        const insight = await InsightModel.create(userId, insightData);
        insights.push(insight);
      } catch (error) {
        console.error('Error creating insight:', error);
      }
    }

    return insights;
  }

  /**
   * Calculate average mood for specific dates
   */
  private static calculateAverageMoodForDates(moodEntries: MoodEntry[], dates: string[]): number {
    const dateSet = new Set(dates);
    const relevantEntries = moodEntries.filter(entry => {
      const entryDate = new Date(entry.date).toISOString().split('T')[0];
      return dateSet.has(entryDate);
    });

    if (relevantEntries.length === 0) return 0;
    
    return relevantEntries.reduce((sum, entry) => sum + entry.moodScore, 0) / relevantEntries.length;
  }

  /**
   * Calculate trend (slope) for mood data
   */
  private static calculateTrend(moodEntries: MoodEntry[]): number {
    if (moodEntries.length < 2) return 0;

    const n = moodEntries.length;
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;

    moodEntries.forEach((entry, index) => {
      const x = index; // Time index
      const y = entry.moodScore;
      
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumXX += x * x;
    });

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    return isNaN(slope) ? 0 : slope;
  }

  /**
   * Get existing insights for a user with optional filtering
   */
  static async getUserInsights(
    userId: number, 
    type?: 'pattern' | 'correlation' | 'trend',
    limit?: number
  ): Promise<Insight[]> {
    if (type) {
      return await InsightModel.findByUserAndType(userId, type);
    }
    return await InsightModel.findByUser(userId, limit);
  }

  /**
   * Clean up old insights for a user
   */
  static async cleanupOldInsights(userId: number, daysOld: number = 30): Promise<number> {
    return await InsightModel.deleteOldInsights(userId, daysOld);
  }

  /**
   * Get insight statistics for a user
   */
  static async getInsightStats(userId: number): Promise<{ [key: string]: number }> {
    return await InsightModel.getInsightCounts(userId);
  }
}