import { MoodEntryModel } from '../models/MoodEntry';
import { ScreenTimeEntryModel } from '../models/ScreenTimeEntry';
import { MoodEntry, ScreenTimeEntry } from '../models/types';

export interface TrendPrediction {
  predictedMood: number;
  confidenceLevel: number; // 0-1 scale
  predictionDate: Date;
  basedOnDays: number;
  reliability: 'low' | 'medium' | 'high';
}

export interface CorrelationCoefficient {
  coefficient: number; // Pearson correlation coefficient (-1 to 1)
  pValue: number; // Statistical significance
  significance: 'low' | 'medium' | 'high';
  dataPoints: number;
  confidenceInterval: {
    lower: number;
    upper: number;
  };
}

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  rSquared: number; // Coefficient of determination
  standardError: number;
  equation: string; // Human-readable equation
}

export interface TrendAnalysisResult {
  correlationCoefficient: CorrelationCoefficient;
  moodTrendRegression: LinearRegressionResult;
  screenTimeTrendRegression: LinearRegressionResult;
  predictions: TrendPrediction[];
  dataQuality: {
    completeness: number; // Percentage of days with both mood and screen time data
    consistency: number; // How consistent the data patterns are
    recency: number; // How recent the data is (days since last entry)
  };
}

export class TrendAnalysisService {
  private static readonly MIN_DATA_POINTS = 7;
  private static readonly OPTIMAL_DATA_POINTS = 30;
  private static readonly MAX_PREDICTION_DAYS = 7;

  /**
   * Perform comprehensive trend analysis for a user
   */
  static async analyzeTrends(userId: number, days: number = 30): Promise<TrendAnalysisResult> {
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

    // Calculate correlation coefficient
    const correlationCoefficient = this.calculateCorrelationCoefficient(moodEntries, screenTimeEntries);

    // Perform linear regression for mood trend
    const moodTrendRegression = this.performLinearRegression(
      moodEntries.map((entry, index) => ({ x: index, y: entry.moodScore }))
    );

    // Perform linear regression for screen time trend
    const screenTimeTrendRegression = this.performLinearRegression(
      screenTimeEntries.map((entry, index) => ({ x: index, y: entry.totalMinutes }))
    );

    // Generate predictions
    const predictions = this.generatePredictions(
      moodEntries,
      screenTimeEntries,
      moodTrendRegression,
      correlationCoefficient
    );

    // Assess data quality
    const dataQuality = this.assessDataQuality(moodEntries, screenTimeEntries, days);

    return {
      correlationCoefficient,
      moodTrendRegression,
      screenTimeTrendRegression,
      predictions,
      dataQuality
    };
  }

  /**
   * Calculate Pearson correlation coefficient with statistical significance
   */
  private static calculateCorrelationCoefficient(
    moodEntries: MoodEntry[],
    screenTimeEntries: ScreenTimeEntry[]
  ): CorrelationCoefficient {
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
        pValue: 1,
        significance: 'low',
        dataPoints: dataPairs.length,
        confidenceInterval: { lower: 0, upper: 0 }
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

    // Calculate t-statistic for significance testing
    const tStatistic = coefficient * Math.sqrt((n - 2) / (1 - coefficient * coefficient));
    
    // Calculate p-value (simplified approximation)
    const pValue = this.calculatePValue(Math.abs(tStatistic), n - 2);

    // Determine significance
    let significance: 'low' | 'medium' | 'high' = 'low';
    if (pValue < 0.01 && Math.abs(coefficient) > 0.5) {
      significance = 'high';
    } else if (pValue < 0.05 && Math.abs(coefficient) > 0.3) {
      significance = 'medium';
    }

    // Calculate confidence interval (95%)
    const zScore = 1.96; // 95% confidence
    const standardError = Math.sqrt((1 - coefficient * coefficient) / (n - 2));
    const margin = zScore * standardError;

    return {
      coefficient,
      pValue,
      significance,
      dataPoints: n,
      confidenceInterval: {
        lower: Math.max(-1, coefficient - margin),
        upper: Math.min(1, coefficient + margin)
      }
    };
  }

  /**
   * Perform linear regression analysis
   */
  private static performLinearRegression(
    dataPoints: Array<{ x: number; y: number }>
  ): LinearRegressionResult {
    if (dataPoints.length < 2) {
      return {
        slope: 0,
        intercept: 0,
        rSquared: 0,
        standardError: 0,
        equation: 'Insufficient data'
      };
    }

    const n = dataPoints.length;
    const sumX = dataPoints.reduce((sum, point) => sum + point.x, 0);
    const sumY = dataPoints.reduce((sum, point) => sum + point.y, 0);
    const sumXY = dataPoints.reduce((sum, point) => sum + point.x * point.y, 0);
    const sumXX = dataPoints.reduce((sum, point) => sum + point.x * point.x, 0);
    const sumYY = dataPoints.reduce((sum, point) => sum + point.y * point.y, 0);

    // Calculate slope and intercept
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Calculate R-squared
    const meanY = sumY / n;
    const totalSumSquares = dataPoints.reduce((sum, point) => sum + Math.pow(point.y - meanY, 2), 0);
    const residualSumSquares = dataPoints.reduce((sum, point) => {
      const predicted = slope * point.x + intercept;
      return sum + Math.pow(point.y - predicted, 2);
    }, 0);
    
    const rSquared = totalSumSquares === 0 ? 0 : 1 - (residualSumSquares / totalSumSquares);

    // Calculate standard error
    const standardError = Math.sqrt(residualSumSquares / (n - 2));

    // Create human-readable equation
    const slopeStr = slope >= 0 ? `+${slope.toFixed(3)}` : slope.toFixed(3);
    const interceptStr = intercept >= 0 ? `+${intercept.toFixed(3)}` : intercept.toFixed(3);
    const equation = `y = ${slopeStr}x ${interceptStr}`;

    return {
      slope,
      intercept,
      rSquared,
      standardError,
      equation
    };
  }

  /**
   * Generate mood predictions based on current trends
   */
  private static generatePredictions(
    moodEntries: MoodEntry[],
    screenTimeEntries: ScreenTimeEntry[],
    moodRegression: LinearRegressionResult,
    correlation: CorrelationCoefficient
  ): TrendPrediction[] {
    if (moodEntries.length < this.MIN_DATA_POINTS) {
      return [];
    }

    const predictions: TrendPrediction[] = [];
    const lastDataPoint = moodEntries.length - 1;
    const currentDate = new Date();

    // Generate predictions for the next few days
    for (let i = 1; i <= this.MAX_PREDICTION_DAYS; i++) {
      const futureX = lastDataPoint + i;
      const predictedMood = moodRegression.slope * futureX + moodRegression.intercept;
      
      // Ensure predicted mood is within valid range (1-10)
      const clampedMood = Math.max(1, Math.min(10, predictedMood));

      // Calculate confidence level based on data quality and regression fit
      const baseConfidence = Math.max(0.1, moodRegression.rSquared);
      const dataQualityFactor = Math.min(1, moodEntries.length / this.OPTIMAL_DATA_POINTS);
      const correlationFactor = Math.abs(correlation.coefficient) > 0.3 ? 1.2 : 1.0;
      const timeFactor = Math.max(0.5, 1 - (i - 1) * 0.1); // Confidence decreases with time
      
      const confidenceLevel = Math.min(1, baseConfidence * dataQualityFactor * correlationFactor * timeFactor);

      // Determine reliability
      let reliability: 'low' | 'medium' | 'high' = 'low';
      if (confidenceLevel > 0.7 && moodRegression.rSquared > 0.5) {
        reliability = 'high';
      } else if (confidenceLevel > 0.5 && moodRegression.rSquared > 0.3) {
        reliability = 'medium';
      }

      const predictionDate = new Date(currentDate);
      predictionDate.setDate(currentDate.getDate() + i);

      predictions.push({
        predictedMood: Math.round(clampedMood * 10) / 10, // Round to 1 decimal place
        confidenceLevel: Math.round(confidenceLevel * 100) / 100, // Round to 2 decimal places
        predictionDate,
        basedOnDays: moodEntries.length,
        reliability
      });
    }

    return predictions;
  }

  /**
   * Assess the quality of the data for trend analysis
   */
  private static assessDataQuality(
    moodEntries: MoodEntry[],
    screenTimeEntries: ScreenTimeEntry[],
    requestedDays: number
  ): { completeness: number; consistency: number; recency: number } {
    // Calculate completeness (percentage of days with data)
    const totalPossibleDays = requestedDays;
    const daysWithMoodData = moodEntries.length;
    const daysWithScreenTimeData = screenTimeEntries.length;
    const daysWithBothData = this.countDaysWithBothData(moodEntries, screenTimeEntries);
    
    const completeness = Math.round((daysWithBothData / totalPossibleDays) * 100);

    // Calculate consistency (how regular the data entry is)
    const consistency = this.calculateDataConsistency(moodEntries, screenTimeEntries);

    // Calculate recency (days since last entry)
    const lastMoodEntry = moodEntries.length > 0 ? 
      Math.max(...moodEntries.map(entry => new Date(entry.date).getTime())) : 0;
    const lastScreenTimeEntry = screenTimeEntries.length > 0 ? 
      Math.max(...screenTimeEntries.map(entry => new Date(entry.date).getTime())) : 0;
    
    const lastEntry = Math.max(lastMoodEntry, lastScreenTimeEntry);
    const daysSinceLastEntry = lastEntry > 0 ? 
      Math.floor((Date.now() - lastEntry) / (1000 * 60 * 60 * 24)) : 999;
    
    const recency = Math.max(0, 100 - daysSinceLastEntry * 10); // Decreases by 10 points per day

    return {
      completeness: Math.max(0, Math.min(100, completeness)),
      consistency: Math.max(0, Math.min(100, consistency)),
      recency: Math.max(0, Math.min(100, recency))
    };
  }

  /**
   * Count days that have both mood and screen time data
   */
  private static countDaysWithBothData(moodEntries: MoodEntry[], screenTimeEntries: ScreenTimeEntry[]): number {
    const moodDates = new Set(moodEntries.map(entry => new Date(entry.date).toISOString().split('T')[0]));
    const screenTimeDates = new Set(screenTimeEntries.map(entry => new Date(entry.date).toISOString().split('T')[0]));
    
    let count = 0;
    for (const date of moodDates) {
      if (screenTimeDates.has(date)) {
        count++;
      }
    }
    return count;
  }

  /**
   * Calculate data consistency score
   */
  private static calculateDataConsistency(moodEntries: MoodEntry[], screenTimeEntries: ScreenTimeEntry[]): number {
    if (moodEntries.length < 3 || screenTimeEntries.length < 3) {
      return 0;
    }

    // Calculate gaps in data entry
    const moodDates = moodEntries.map(entry => new Date(entry.date).getTime()).sort((a, b) => a - b);
    const screenTimeDates = screenTimeEntries.map(entry => new Date(entry.date).getTime()).sort((a, b) => a - b);

    // Calculate average gap between entries
    const moodGaps = [];
    for (let i = 1; i < moodDates.length; i++) {
      moodGaps.push((moodDates[i] - moodDates[i - 1]) / (1000 * 60 * 60 * 24)); // Convert to days
    }

    const screenTimeGaps = [];
    for (let i = 1; i < screenTimeDates.length; i++) {
      screenTimeGaps.push((screenTimeDates[i] - screenTimeDates[i - 1]) / (1000 * 60 * 60 * 24));
    }

    // Calculate consistency score (lower gaps = higher consistency)
    const avgMoodGap = moodGaps.reduce((sum, gap) => sum + gap, 0) / moodGaps.length;
    const avgScreenTimeGap = screenTimeGaps.reduce((sum, gap) => sum + gap, 0) / screenTimeGaps.length;
    const avgGap = (avgMoodGap + avgScreenTimeGap) / 2;

    // Score decreases as gaps increase (ideal is 1 day gap)
    const consistencyScore = Math.max(0, 100 - (avgGap - 1) * 20);
    
    return Math.round(consistencyScore);
  }

  /**
   * Calculate p-value approximation for t-statistic
   */
  private static calculatePValue(tStat: number, degreesOfFreedom: number): number {
    // Simplified p-value calculation using approximation
    // For more accurate results, a proper statistical library should be used
    if (degreesOfFreedom < 1) return 1;
    
    // Very rough approximation for demonstration purposes
    if (tStat > 2.576) return 0.01; // 99% confidence
    if (tStat > 1.96) return 0.05;  // 95% confidence
    if (tStat > 1.645) return 0.1;  // 90% confidence
    
    return Math.max(0.1, 1 - (tStat / 3)); // Linear approximation for lower values
  }

  /**
   * Get trend analysis summary for dashboard display
   */
  static async getTrendSummary(userId: number): Promise<{
    overallTrend: 'improving' | 'stable' | 'declining';
    correlationStrength: 'weak' | 'moderate' | 'strong';
    predictionReliability: 'low' | 'medium' | 'high';
    nextDayPrediction?: number;
  }> {
    try {
      const analysis = await this.analyzeTrends(userId, 30);
      
      // Determine overall trend based on mood regression slope
      let overallTrend: 'improving' | 'stable' | 'declining' = 'stable';
      if (analysis.moodTrendRegression.slope > 0.05) {
        overallTrend = 'improving';
      } else if (analysis.moodTrendRegression.slope < -0.05) {
        overallTrend = 'declining';
      }

      // Determine correlation strength
      let correlationStrength: 'weak' | 'moderate' | 'strong' = 'weak';
      const absCorr = Math.abs(analysis.correlationCoefficient.coefficient);
      if (absCorr > 0.7) {
        correlationStrength = 'strong';
      } else if (absCorr > 0.4) {
        correlationStrength = 'moderate';
      }

      // Get prediction reliability
      const predictionReliability = analysis.predictions.length > 0 ? 
        analysis.predictions[0].reliability : 'low';

      // Get next day prediction
      const nextDayPrediction = analysis.predictions.length > 0 ? 
        analysis.predictions[0].predictedMood : undefined;

      return {
        overallTrend,
        correlationStrength,
        predictionReliability,
        nextDayPrediction
      };
    } catch (error) {
      console.error('Error getting trend summary:', error);
      return {
        overallTrend: 'stable',
        correlationStrength: 'weak',
        predictionReliability: 'low'
      };
    }
  }
}