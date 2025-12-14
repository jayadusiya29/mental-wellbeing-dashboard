import { MoodEntryModel } from '../models/MoodEntry';
import { ScreenTimeEntryModel } from '../models/ScreenTimeEntry';

export interface WellnessScore {
  score: number; // 0-100 scale
  level: 'excellent' | 'good' | 'fair' | 'poor';
  todaysMood?: number;
  todaysScreenTime?: number;
  recentTrend: 'improving' | 'stable' | 'declining';
  comparisonToAverage: {
    moodComparison: number; // percentage difference from average
    screenTimeComparison: number; // percentage difference from average
  };
}

export class WellnessService {
  /**
   * Calculate today's wellness score for a user
   */
  static async calculateWellnessScore(userId: number): Promise<WellnessScore> {
    const today = new Date().toISOString().split('T')[0];
    
    // Get today's data
    let todaysMood: number | undefined;
    let todaysScreenTime: number | undefined;
    
    try {
      const moodEntry = await MoodEntryModel.findByUserAndDate(userId, today);
      todaysMood = moodEntry.moodScore;
    } catch (error) {
      // No mood entry for today
    }
    
    try {
      const screenTimeEntry = await ScreenTimeEntryModel.findByUserAndDate(userId, today);
      todaysScreenTime = screenTimeEntry.totalMinutes;
    } catch (error) {
      // No screen time entry for today
    }
    
    // Get historical averages (last 30 days)
    const averageMood = await MoodEntryModel.getAverageForUser(userId, 30) || 0;
    const averageScreenTime = await ScreenTimeEntryModel.getAverageForUser(userId, 30) || 0;
    
    // Get recent trend (last 7 days)
    const recentTrend = await this.calculateRecentTrend(userId);
    
    // Calculate wellness score
    const score = this.computeWellnessScore(
      todaysMood,
      todaysScreenTime,
      averageMood,
      averageScreenTime
    );
    
    // Determine wellness level
    const level = this.getWellnessLevel(score);
    
    // Calculate comparison to average
    const comparisonToAverage = {
      moodComparison: todaysMood && averageMood > 0 
        ? ((todaysMood - averageMood) / averageMood) * 100 
        : 0,
      screenTimeComparison: todaysScreenTime && averageScreenTime > 0 
        ? ((todaysScreenTime - averageScreenTime) / averageScreenTime) * 100 
        : 0
    };
    
    return {
      score,
      level,
      todaysMood,
      todaysScreenTime,
      recentTrend,
      comparisonToAverage
    };
  }
  
  /**
   * Compute the wellness score based on mood and screen time data
   */
  private static computeWellnessScore(
    todaysMood?: number,
    todaysScreenTime?: number,
    averageMood: number = 0,
    averageScreenTime: number = 0
  ): number {
    let score = 50; // Base score
    
    // Mood component (40% of score)
    if (todaysMood) {
      const moodScore = (todaysMood / 10) * 40; // Convert 1-10 to 0-40
      score = score - 20 + moodScore; // Replace base mood component
    } else if (averageMood > 0) {
      // Use average mood if today's mood is not available
      const moodScore = (averageMood / 10) * 40;
      score = score - 20 + moodScore;
    }
    
    // Screen time component (30% of score)
    if (todaysScreenTime !== undefined) {
      // Optimal screen time is considered to be 2-4 hours (120-240 minutes)
      // Score decreases as screen time deviates from optimal range
      let screenTimeScore = 30;
      
      if (todaysScreenTime <= 120) {
        // Very low screen time - good
        screenTimeScore = 30;
      } else if (todaysScreenTime <= 240) {
        // Optimal range - excellent
        screenTimeScore = 30;
      } else if (todaysScreenTime <= 360) {
        // Moderate usage - fair
        screenTimeScore = 20;
      } else if (todaysScreenTime <= 480) {
        // High usage - poor
        screenTimeScore = 10;
      } else {
        // Excessive usage - very poor
        screenTimeScore = 0;
      }
      
      score = score - 15 + screenTimeScore; // Replace base screen time component
    } else if (averageScreenTime > 0) {
      // Use average screen time if today's data is not available
      let screenTimeScore = 30;
      
      if (averageScreenTime <= 120) {
        screenTimeScore = 30;
      } else if (averageScreenTime <= 240) {
        screenTimeScore = 30;
      } else if (averageScreenTime <= 360) {
        screenTimeScore = 20;
      } else if (averageScreenTime <= 480) {
        screenTimeScore = 10;
      } else {
        screenTimeScore = 0;
      }
      
      score = score - 15 + screenTimeScore;
    }
    
    // Consistency bonus (20% of score)
    // This would be based on how consistent the user is with data entry
    // For now, we'll give a base consistency score
    const consistencyScore = 20;
    score = score - 10 + consistencyScore;
    
    // Ensure score is within bounds
    return Math.max(0, Math.min(100, Math.round(score)));
  }
  
  /**
   * Determine wellness level based on score
   */
  private static getWellnessLevel(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (score >= 80) return 'excellent';
    if (score >= 65) return 'good';
    if (score >= 50) return 'fair';
    return 'poor';
  }
  
  /**
   * Calculate recent trend based on last 7 days of data
   */
  private static async calculateRecentTrend(userId: number): Promise<'improving' | 'stable' | 'declining'> {
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    try {
      const recentMoodEntries = await MoodEntryModel.findByUserInDateRange(userId, startDate, endDate);
      const recentScreenTimeEntries = await ScreenTimeEntryModel.findByUserInDateRange(userId, startDate, endDate);
      
      if (recentMoodEntries.length < 3) {
        return 'stable'; // Not enough data to determine trend
      }
      
      // Calculate trend based on mood scores
      const moodScores = recentMoodEntries.map(entry => entry.moodScore);
      const firstHalf = moodScores.slice(0, Math.floor(moodScores.length / 2));
      const secondHalf = moodScores.slice(Math.floor(moodScores.length / 2));
      
      const firstHalfAvg = firstHalf.reduce((sum, score) => sum + score, 0) / firstHalf.length;
      const secondHalfAvg = secondHalf.reduce((sum, score) => sum + score, 0) / secondHalf.length;
      
      const moodTrendDiff = secondHalfAvg - firstHalfAvg;
      
      // Also consider screen time trend (inverse relationship)
      let screenTimeTrendDiff = 0;
      if (recentScreenTimeEntries.length >= 3) {
        const screenTimes = recentScreenTimeEntries.map(entry => entry.totalMinutes);
        const firstHalfST = screenTimes.slice(0, Math.floor(screenTimes.length / 2));
        const secondHalfST = screenTimes.slice(Math.floor(screenTimes.length / 2));
        
        const firstHalfSTAvg = firstHalfST.reduce((sum, time) => sum + time, 0) / firstHalfST.length;
        const secondHalfSTAvg = secondHalfST.reduce((sum, time) => sum + time, 0) / secondHalfST.length;
        
        // Inverse relationship: decreasing screen time is positive
        screenTimeTrendDiff = (firstHalfSTAvg - secondHalfSTAvg) / 60; // Convert to hours and invert
      }
      
      // Combine mood and screen time trends
      const overallTrend = moodTrendDiff + (screenTimeTrendDiff * 0.5); // Weight mood more heavily
      
      if (overallTrend > 0.5) return 'improving';
      if (overallTrend < -0.5) return 'declining';
      return 'stable';
      
    } catch (error) {
      console.error('Error calculating trend:', error);
      return 'stable';
    }
  }
}