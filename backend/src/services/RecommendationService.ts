import { MoodEntryModel } from '../models/MoodEntry';
import { ScreenTimeEntryModel } from '../models/ScreenTimeEntry';
import { RecommendationModel, CreateRecommendationRequest } from '../models/Recommendation';
import { MoodEntry, ScreenTimeEntry, Recommendation } from '../models/types';

export interface RecommendationGenerationResult {
  recommendations: Recommendation[];
  totalGenerated: number;
  priorityDistribution: { [key: number]: number };
}

export interface UsageAnalysis {
  averageDailyUsage: number;
  highUsageDays: number;
  peakUsageDay: { date: string; minutes: number };
  usageTrend: 'increasing' | 'decreasing' | 'stable';
}

export interface MoodAnalysis {
  averageMood: number;
  lowMoodDays: number;
  moodTrend: 'improving' | 'declining' | 'stable';
  moodVariability: number;
}

export interface PersonalizationFactors {
  usageAnalysis: UsageAnalysis;
  moodAnalysis: MoodAnalysis;
  correlationStrength: number;
  dataQuality: 'high' | 'medium' | 'low';
}

export class RecommendationService {
  private static readonly MIN_DATA_POINTS = 7; // Minimum 7 days of data
  private static readonly HIGH_USAGE_THRESHOLD = 240; // 4 hours in minutes
  private static readonly LOW_MOOD_THRESHOLD = 4; // Mood score below 4 is considered low
  private static readonly STRONG_CORRELATION_THRESHOLD = 0.5;

  /**
   * Generate personalized recommendations for a user
   */
  static async generateRecommendations(userId: number, days: number = 30): Promise<RecommendationGenerationResult> {
    // Get user data for analysis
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
        recommendations: [],
        totalGenerated: 0,
        priorityDistribution: {}
      };
    }

    // Analyze user patterns for personalization
    const personalizationFactors = this.analyzeUserPatterns(moodEntries, screenTimeEntries);

    // Generate recommendations based on analysis
    const recommendationRequests = this.generateRecommendationRequests(personalizationFactors);

    // Create recommendations in database with prioritization
    const recommendations: Recommendation[] = [];
    const priorityDistribution: { [key: number]: number } = {};

    for (const request of recommendationRequests) {
      try {
        const recommendation = await RecommendationModel.create(userId, request);
        recommendations.push(recommendation);
        
        priorityDistribution[request.priority] = (priorityDistribution[request.priority] || 0) + 1;
      } catch (error) {
        console.error('Error creating recommendation:', error);
      }
    }

    // Sort recommendations by priority for return
    recommendations.sort((a, b) => b.priority - a.priority);

    return {
      recommendations,
      totalGenerated: recommendations.length,
      priorityDistribution
    };
  }

  /**
   * Analyze user patterns to inform personalized recommendations
   */
  private static analyzeUserPatterns(moodEntries: MoodEntry[], screenTimeEntries: ScreenTimeEntry[]): PersonalizationFactors {
    const usageAnalysis = this.analyzeUsagePatterns(screenTimeEntries);
    const moodAnalysis = this.analyzeMoodPatterns(moodEntries);
    const correlationStrength = this.calculateMoodUsageCorrelation(moodEntries, screenTimeEntries);
    
    // Determine data quality based on consistency and volume
    let dataQuality: 'high' | 'medium' | 'low' = 'low';
    if (moodEntries.length >= 21 && screenTimeEntries.length >= 21) {
      dataQuality = 'high';
    } else if (moodEntries.length >= 14 && screenTimeEntries.length >= 14) {
      dataQuality = 'medium';
    }

    return {
      usageAnalysis,
      moodAnalysis,
      correlationStrength,
      dataQuality
    };
  }

  /**
   * Analyze screen time usage patterns
   */
  private static analyzeUsagePatterns(screenTimeEntries: ScreenTimeEntry[]): UsageAnalysis {
    const totalUsage = screenTimeEntries.reduce((sum, entry) => sum + entry.totalMinutes, 0);
    const averageDailyUsage = totalUsage / screenTimeEntries.length;
    
    const highUsageDays = screenTimeEntries.filter(entry => entry.totalMinutes > this.HIGH_USAGE_THRESHOLD).length;
    
    const peakUsageEntry = screenTimeEntries.reduce((max, entry) => 
      entry.totalMinutes > max.totalMinutes ? entry : max
    );
    const peakUsageDay = {
      date: new Date(peakUsageEntry.date).toISOString().split('T')[0],
      minutes: peakUsageEntry.totalMinutes
    };

    // Calculate usage trend (simple linear regression)
    const usageTrendSlope = this.calculateTrend(screenTimeEntries.map(entry => entry.totalMinutes));
    const usageTrend: 'increasing' | 'decreasing' | 'stable' = 
      usageTrendSlope === 'improving' ? 'decreasing' : 
      usageTrendSlope === 'declining' ? 'increasing' : 'stable';

    return {
      averageDailyUsage,
      highUsageDays,
      peakUsageDay,
      usageTrend
    };
  }

  /**
   * Analyze mood patterns
   */
  private static analyzeMoodPatterns(moodEntries: MoodEntry[]): MoodAnalysis {
    const totalMood = moodEntries.reduce((sum, entry) => sum + entry.moodScore, 0);
    const averageMood = totalMood / moodEntries.length;
    
    const lowMoodDays = moodEntries.filter(entry => entry.moodScore <= this.LOW_MOOD_THRESHOLD).length;
    
    // Calculate mood trend
    const moodTrend = this.calculateTrend(moodEntries.map(entry => entry.moodScore));
    
    // Calculate mood variability (standard deviation)
    const moodVariance = moodEntries.reduce((sum, entry) => 
      sum + Math.pow(entry.moodScore - averageMood, 2), 0
    ) / moodEntries.length;
    const moodVariability = Math.sqrt(moodVariance);

    return {
      averageMood,
      lowMoodDays,
      moodTrend,
      moodVariability
    };
  }

  /**
   * Calculate correlation between mood and screen time
   */
  private static calculateMoodUsageCorrelation(moodEntries: MoodEntry[], screenTimeEntries: ScreenTimeEntry[]): number {
    // Create aligned data pairs (same dates)
    const dataPairs: Array<{ mood: number; screenTime: number }> = [];
    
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
          screenTime: screenTimeMap.get(date)!
        });
      }
    }

    if (dataPairs.length < 3) return 0;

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

    return denominator === 0 ? 0 : numerator / denominator;
  }

  /**
   * Calculate trend (slope) for a series of values
   */
  private static calculateTrend(values: number[]): 'improving' | 'declining' | 'stable' {
    if (values.length < 2) return 'stable';

    const n = values.length;
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;

    values.forEach((value, index) => {
      const x = index;
      const y = value;
      
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumXX += x * x;
    });

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    
    if (isNaN(slope)) return 'stable';
    if (slope > 0.1) return 'improving';
    if (slope < -0.1) return 'declining';
    return 'stable';
  }

  /**
   * Generate recommendation requests based on personalization factors
   */
  private static generateRecommendationRequests(factors: PersonalizationFactors): CreateRecommendationRequest[] {
    const recommendations: CreateRecommendationRequest[] = [];

    // Usage Reduction Recommendations
    if (factors.usageAnalysis.averageDailyUsage > this.HIGH_USAGE_THRESHOLD) {
      const targetReduction = Math.round(factors.usageAnalysis.averageDailyUsage * 0.25); // 25% reduction
      const targetMinutes = Math.round(factors.usageAnalysis.averageDailyUsage - targetReduction);
      
      recommendations.push({
        category: 'usage_reduction',
        title: 'Reduce Daily Screen Time',
        description: `Your average daily screen time is ${Math.round(factors.usageAnalysis.averageDailyUsage)} minutes. Consider reducing it to ${targetMinutes} minutes per day to improve your mood.`,
        targetMetric: `${targetMinutes} minutes per day`,
        expectedImpact: `Based on your data patterns, reducing screen time could improve your mood by an estimated ${this.estimateMoodImprovement(factors)}%`,
        priority: this.calculatePriority(factors, 'usage_reduction')
      });
    }

    // Timing-based Recommendations
    if (factors.usageAnalysis.highUsageDays > factors.usageAnalysis.averageDailyUsage * 0.3) {
      recommendations.push({
        category: 'timing',
        title: 'Set Daily Usage Limits',
        description: `You have ${factors.usageAnalysis.highUsageDays} days with high usage (>4 hours). Setting daily limits can help maintain consistent, healthier usage patterns.`,
        targetMetric: '4 hours maximum per day',
        expectedImpact: 'Consistent usage patterns are associated with more stable mood levels',
        priority: this.calculatePriority(factors, 'timing')
      });
    }

    // Behavior Change Recommendations
    if (factors.correlationStrength < -this.STRONG_CORRELATION_THRESHOLD) {
      recommendations.push({
        category: 'behavior_change',
        title: 'Replace Screen Time with Mood-Boosting Activities',
        description: `Your data shows a strong negative correlation between screen time and mood. Consider replacing some screen time with activities like exercise, reading, or socializing.`,
        targetMetric: 'Replace 30-60 minutes of screen time daily',
        expectedImpact: 'Alternative activities could help break the negative mood-usage cycle',
        priority: this.calculatePriority(factors, 'behavior_change')
      });
    }

    // Positive Reinforcement for Good Patterns
    if (factors.moodAnalysis.moodTrend === 'improving' && factors.usageAnalysis.usageTrend === 'decreasing') {
      recommendations.push({
        category: 'behavior_change',
        title: 'Keep Up the Great Work!',
        description: `Excellent progress! Your mood is improving while your screen time is decreasing. Continue with your current approach - it's working well for you.`,
        targetMetric: 'Maintain current patterns',
        expectedImpact: 'Continuing these positive changes will likely lead to sustained mood improvements',
        priority: this.calculatePriority(factors, 'positive_reinforcement')
      });
    }

    // Data Quality Specific Recommendations
    if (factors.dataQuality === 'low') {
      recommendations.push({
        category: 'behavior_change',
        title: 'Improve Data Tracking Consistency',
        description: `More consistent data tracking will help generate better personalized insights and recommendations. Try to log your mood and screen time daily.`,
        targetMetric: 'Daily mood and screen time entries',
        expectedImpact: 'Better data leads to more accurate and helpful recommendations',
        priority: 2
      });
    }

    // High Variability Recommendations
    if (factors.moodAnalysis.moodVariability > 2.5) {
      recommendations.push({
        category: 'behavior_change',
        title: 'Focus on Mood Stability',
        description: `Your mood shows high variability. Consider establishing consistent daily routines and monitoring what factors contribute to your mood swings.`,
        targetMetric: 'Reduce mood variability by 20%',
        expectedImpact: 'More stable mood patterns are associated with better overall well-being',
        priority: this.calculatePriority(factors, 'mood_stability')
      });
    }

    return recommendations;
  }

  /**
   * Calculate priority for recommendations based on personalization factors
   */
  private static calculatePriority(factors: PersonalizationFactors, type: string): number {
    let basePriority = 3; // Default medium priority

    // Adjust based on correlation strength
    if (Math.abs(factors.correlationStrength) > this.STRONG_CORRELATION_THRESHOLD) {
      basePriority += 2;
    }

    // Adjust based on data quality
    if (factors.dataQuality === 'high') {
      basePriority += 1;
    } else if (factors.dataQuality === 'low') {
      basePriority -= 1;
    }

    // Type-specific adjustments
    switch (type) {
      case 'usage_reduction':
        if (factors.usageAnalysis.averageDailyUsage > this.HIGH_USAGE_THRESHOLD * 1.5) {
          basePriority += 2;
        }
        break;
      case 'timing':
        if (factors.usageAnalysis.highUsageDays > 10) {
          basePriority += 1;
        }
        break;
      case 'behavior_change':
        if (factors.moodAnalysis.lowMoodDays > 7) {
          basePriority += 2;
        }
        break;
      case 'positive_reinforcement':
        basePriority = 4; // Always medium-high priority for positive feedback
        break;
      case 'mood_stability':
        if (factors.moodAnalysis.moodVariability > 3) {
          basePriority += 1;
        }
        break;
    }

    // Ensure priority is within valid range (1-10)
    return Math.max(1, Math.min(10, basePriority));
  }

  /**
   * Estimate potential mood improvement from usage reduction
   */
  private static estimateMoodImprovement(factors: PersonalizationFactors): number {
    const correlationImpact = Math.abs(factors.correlationStrength) * 15; // Up to 15% based on correlation
    const usageImpact = Math.min(10, (factors.usageAnalysis.averageDailyUsage - this.HIGH_USAGE_THRESHOLD) / 60 * 5); // Up to 10% based on excess usage
    
    return Math.round(correlationImpact + usageImpact);
  }

  /**
   * Get existing recommendations for a user with optional filtering
   */
  static async getUserRecommendations(
    userId: number,
    category?: 'usage_reduction' | 'timing' | 'behavior_change',
    limit?: number
  ): Promise<Recommendation[]> {
    if (category) {
      return await RecommendationModel.findByUserAndCategory(userId, category);
    }
    return await RecommendationModel.findByUser(userId, limit);
  }

  /**
   * Get top priority recommendations for a user
   */
  static async getTopRecommendations(userId: number, limit: number = 5): Promise<Recommendation[]> {
    return await RecommendationModel.findTopPriority(userId, limit);
  }

  /**
   * Clean up old recommendations for a user
   */
  static async cleanupOldRecommendations(userId: number, daysOld: number = 30): Promise<number> {
    return await RecommendationModel.deleteOldRecommendations(userId, daysOld);
  }

  /**
   * Get recommendation statistics for a user
   */
  static async getRecommendationStats(userId: number): Promise<{ [key: string]: number }> {
    return await RecommendationModel.getCategoryCounts(userId);
  }

  /**
   * Update recommendation priority
   */
  static async updateRecommendationPriority(id: number, priority: number): Promise<Recommendation> {
    if (priority < 1 || priority > 10) {
      throw new Error('Priority must be between 1 and 10');
    }
    return await RecommendationModel.updatePriority(id, priority);
  }
}