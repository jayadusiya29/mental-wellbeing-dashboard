// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Mood entry types
export interface MoodEntry {
  id: number;
  userId: number;
  date: Date;
  moodScore: number; // 1-10 scale
  notes?: string;
  factors?: string[]; // contributing factors
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateMoodEntryRequest {
  date: string; // ISO date string
  moodScore: number;
  notes?: string;
  factors?: string[];
}

export interface UpdateMoodEntryRequest {
  moodScore?: number;
  notes?: string;
  factors?: string[];
}

// User types
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  timezone: string;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt?: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  notifications: boolean;
  dataRetention: number; // days
  privacyLevel: 'public' | 'private';
}

// Screen time types
export interface ScreenTimeEntry {
  id: number;
  userId: number;
  date: Date;
  totalMinutes: number;
  platformBreakdown: PlatformUsage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PlatformUsage {
  platform: string;
  minutes: number;
  sessions: number;
}

export interface CreateScreenTimeRequest {
  date: string; // ISO date string
  totalMinutes: number;
  platformBreakdown?: PlatformUsage[];
}

export interface UpdateScreenTimeRequest {
  totalMinutes?: number;
  platformBreakdown?: PlatformUsage[];
}

// Auth types
export interface AuthResponse {
  user: User;
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  timezone?: string;
  preferences?: Partial<UserPreferences>;
}

// Visualization types
export interface ChartDataPoint {
  date: string;
  moodScore: number;
  screenTime: number;
  formattedDate?: string;
}

export interface HeatmapDataPoint {
  day: string;
  hour?: number;
  moodScore: number;
  screenTime: number;
  intensity: number; // 0-1 scale for heatmap coloring
}

export interface ScatterPlotDataPoint {
  moodScore: number;
  screenTime: number;
  date: string;
}

export interface DateRange {
  startDate: string;
  endDate: string;
}

export interface VisualizationProps {
  data: ChartDataPoint[];
  dateRange?: DateRange;
  onDateRangeChange?: (range: DateRange) => void;
  loading?: boolean;
  error?: string;
}

// Wellness types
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

// Insight types
export interface Insight {
  id: number;
  userId: number;
  type: 'pattern' | 'correlation' | 'trend';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  dataSupport: string;
  generatedAt: Date;
}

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

// Recommendation types
export interface Recommendation {
  id: number;
  userId: number;
  category: 'usage_reduction' | 'timing' | 'behavior_change';
  title: string;
  description: string;
  targetMetric: string;
  expectedImpact: string;
  priority: number;
  generatedAt: Date;
}

export interface RecommendationGenerationResult {
  recommendations: Recommendation[];
  totalGenerated: number;
  priorityDistribution: { [key: number]: number };
}

// Trend Analysis types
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

export interface TrendSummary {
  overallTrend: 'improving' | 'stable' | 'declining';
  correlationStrength: 'weak' | 'moderate' | 'strong';
  predictionReliability: 'low' | 'medium' | 'high';
  nextDayPrediction?: number;
}