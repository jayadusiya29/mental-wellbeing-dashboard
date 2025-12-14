/**
 * Chart utilities for consistent color coding and data formatting
 */

// Color scheme for mood visualization (Requirements 3.4)
export const MOOD_COLORS = {
  positive: '#22c55e', // Green for positive mood (7-10)
  neutral: '#f59e0b',  // Orange for neutral mood (4-6)
  low: '#ef4444',      // Red for low mood (1-3)
} as const;

// Additional colors for charts
export const CHART_COLORS = {
  screenTime: '#3b82f6', // Blue for screen time
  background: '#f8fafc',
  grid: '#e2e8f0',
  text: '#374151',
} as const;

/**
 * Get mood color based on mood score
 * @param moodScore - Mood score from 1-10
 * @returns Color hex code
 */
export function getMoodColor(moodScore: number): string {
  if (moodScore >= 7) return MOOD_COLORS.positive;
  if (moodScore >= 4) return MOOD_COLORS.neutral;
  return MOOD_COLORS.low;
}

/**
 * Get mood category label
 * @param moodScore - Mood score from 1-10
 * @returns Category label
 */
export function getMoodCategory(moodScore: number): 'positive' | 'neutral' | 'low' {
  if (moodScore >= 7) return 'positive';
  if (moodScore >= 4) return 'neutral';
  return 'low';
}

/**
 * Format date for display in charts
 * @param dateString - ISO date string
 * @returns Formatted date string
 */
export function formatChartDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric' 
  });
}

/**
 * Format screen time for display
 * @param minutes - Screen time in minutes
 * @returns Formatted time string
 */
export function formatScreenTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) {
    return `${mins}m`;
  }
  
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

/**
 * Calculate intensity for heatmap based on mood and screen time
 * @param moodScore - Mood score from 1-10
 * @param screenTime - Screen time in minutes
 * @param maxScreenTime - Maximum screen time in dataset for normalization
 * @returns Intensity value from 0-1
 */
export function calculateHeatmapIntensity(
  moodScore: number, 
  screenTime: number, 
  maxScreenTime: number
): number {
  // Normalize screen time to 0-1 scale
  const normalizedScreenTime = Math.min(screenTime / maxScreenTime, 1);
  
  // Invert mood score so lower mood = higher intensity
  const invertedMood = (11 - moodScore) / 10;
  
  // Combine both factors (weighted towards mood)
  return (invertedMood * 0.7) + (normalizedScreenTime * 0.3);
}

/**
 * Get day of week from date string
 * @param dateString - ISO date string
 * @returns Day of week (0 = Sunday, 6 = Saturday)
 */
export function getDayOfWeek(dateString: string): number {
  return new Date(dateString).getDay();
}

/**
 * Get day name from day number
 * @param dayNumber - Day of week (0 = Sunday, 6 = Saturday)
 * @returns Day name
 */
export function getDayName(dayNumber: number): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[dayNumber];
}

/**
 * Generate date range for the last N days
 * @param days - Number of days to go back
 * @returns Date range object
 */
export function getLastNDaysRange(days: number): { startDate: string; endDate: string } {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - days + 1);
  
  return {
    startDate: startDate.toISOString().split('T')[0],
    endDate: endDate.toISOString().split('T')[0],
  };
}