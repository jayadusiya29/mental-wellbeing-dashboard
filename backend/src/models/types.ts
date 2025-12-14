// User related types
export interface User {
  id: number;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  timezone: string;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  notifications: boolean;
  dataRetention: number; // days
  privacyLevel: 'public' | 'private';
}

export interface CreateUserRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  timezone?: string;
  preferences?: Partial<UserPreferences>;
}

export interface LoginRequest {
  email: string;
  password: string;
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

// Analytics types
export interface CorrelationData {
  userId: number;
  correlationCoefficient: number;
  confidence: number;
  dataPoints: number;
  timeRange: DateRange;
  significance: 'low' | 'medium' | 'high';
}

export interface DateRange {
  startDate: Date;
  endDate: Date;
}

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

// Dashboard types
export interface DashboardSummary {
  todaysMood?: number;
  todaysScreenTime?: number;
  wellnessScore: number;
  recentTrend: 'improving' | 'stable' | 'declining';
  insights: Insight[];
  recommendations: Recommendation[];
  trendSummary?: TrendSummary;
}

// Import Express Request type
import { Request } from 'express';

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Authentication types
export interface AuthTokenPayload {
  userId: number;
  email: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}