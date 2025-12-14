import React, { useState, useEffect } from 'react';
import { TrendAnalysisService } from '../services/api';
import { 
  TrendAnalysisResult, 
  TrendSummary
} from '../types';

interface TrendAnalysisPanelProps {
  className?: string;
}

const TrendAnalysisPanel: React.FC<TrendAnalysisPanelProps> = ({ className = '' }) => {
  const [trendAnalysis, setTrendAnalysis] = useState<TrendAnalysisResult | null>(null);
  const [trendSummary, setTrendSummary] = useState<TrendSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDays, setSelectedDays] = useState(30);

  useEffect(() => {
    loadTrendData();
  }, [selectedDays]);

  const loadTrendData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [analysisData, summaryData] = await Promise.all([
        TrendAnalysisService.getTrendAnalysis(selectedDays),
        TrendAnalysisService.getTrendSummary()
      ]);
      
      setTrendAnalysis(analysisData);
      setTrendSummary(summaryData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load trend data');
    } finally {
      setLoading(false);
    }
  };

  const formatConfidenceLevel = (level: number): string => {
    return `${Math.round(level * 100)}%`;
  };

  const formatDate = (date: Date): string => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const getReliabilityColor = (reliability: 'low' | 'medium' | 'high'): string => {
    switch (reliability) {
      case 'high': return 'text-green-600';
      case 'medium': return 'text-yellow-600';
      case 'low': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getCorrelationDescription = (coefficient: number): string => {
    const abs = Math.abs(coefficient);
    const direction = coefficient < 0 ? 'negative' : 'positive';
    
    if (abs >= 0.7) return `Strong ${direction} correlation`;
    if (abs >= 0.4) return `Moderate ${direction} correlation`;
    if (abs >= 0.2) return `Weak ${direction} correlation`;
    return 'No significant correlation';
  };

  const getTrendIcon = (trend: 'improving' | 'stable' | 'declining'): string => {
    switch (trend) {
      case 'improving': return '📈';
      case 'declining': return '📉';
      case 'stable': return '➡️';
      default: return '➡️';
    }
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        <div className="text-center">
          <div className="text-red-500 mb-2">⚠️</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Trend Analysis</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={loadTrendData}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!trendAnalysis || !trendSummary) {
    return (
      <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        <div className="text-center text-gray-500">
          <p>No trend data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-900">Trend Analysis & Predictions</h2>
        <select
          value={selectedDays}
          onChange={(e) => setSelectedDays(parseInt(e.target.value))}
          className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
          <option value={30}>Last 30 days</option>
          <option value={60}>Last 60 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-600">Overall Trend</p>
              <p className="text-lg font-semibold text-blue-900 capitalize">
                {getTrendIcon(trendSummary.overallTrend)} {trendSummary.overallTrend}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-purple-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-600">Correlation Strength</p>
              <p className="text-lg font-semibold text-purple-900 capitalize">
                {trendSummary.correlationStrength}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-green-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-600">Prediction Reliability</p>
              <p className={`text-lg font-semibold capitalize ${getReliabilityColor(trendSummary.predictionReliability)}`}>
                {trendSummary.predictionReliability}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Correlation Analysis */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Correlation Analysis</h3>
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-600">Correlation Coefficient</p>
              <p className="text-2xl font-bold text-gray-900">
                {trendAnalysis.correlationCoefficient.coefficient.toFixed(3)}
              </p>
              <p className="text-sm text-gray-600">
                {getCorrelationDescription(trendAnalysis.correlationCoefficient.coefficient)}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Statistical Significance</p>
              <p className="text-lg font-semibold text-gray-900 capitalize">
                {trendAnalysis.correlationCoefficient.significance}
              </p>
              <p className="text-sm text-gray-600">
                Based on {trendAnalysis.correlationCoefficient.dataPoints} data points
              </p>
            </div>
          </div>
          
          {trendAnalysis.correlationCoefficient.significance !== 'low' && (
            <div className="mt-3 p-3 bg-blue-100 rounded-md">
              <p className="text-sm text-blue-800">
                <strong>Confidence Interval:</strong> {' '}
                [{trendAnalysis.correlationCoefficient.confidenceInterval.lower.toFixed(3)}, {' '}
                {trendAnalysis.correlationCoefficient.confidenceInterval.upper.toFixed(3)}]
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Mood Predictions */}
      {trendAnalysis.predictions.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Mood Predictions</h3>
          <div className="space-y-3">
            {trendAnalysis.predictions.map((prediction, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-900">
                      {formatDate(prediction.predictionDate)}
                    </p>
                    <p className="text-sm text-gray-600">
                      Predicted mood: <span className="font-semibold">{prediction.predictedMood.toFixed(1)}/10</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-600">
                      Confidence: {formatConfidenceLevel(prediction.confidenceLevel)}
                    </p>
                    <p className={`text-sm font-medium ${getReliabilityColor(prediction.reliability)}`}>
                      {prediction.reliability} reliability
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-3 p-3 bg-yellow-100 rounded-md">
            <p className="text-sm text-yellow-800">
              <strong>Note:</strong> Predictions are based on {trendAnalysis.predictions[0]?.basedOnDays} days of historical data. 
              Accuracy decreases for longer-term predictions.
            </p>
          </div>
        </div>
      )}

      {/* Regression Analysis */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Trend Regression</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-2">Mood Trend</h4>
            <p className="text-sm text-gray-600 mb-1">
              Equation: {trendAnalysis.moodTrendRegression.equation}
            </p>
            <p className="text-sm text-gray-600 mb-1">
              R² = {trendAnalysis.moodTrendRegression.rSquared.toFixed(3)}
            </p>
            <p className="text-sm text-gray-600">
              {trendAnalysis.moodTrendRegression.slope > 0 ? 'Improving' : 
               trendAnalysis.moodTrendRegression.slope < 0 ? 'Declining' : 'Stable'} trend
            </p>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-2">Screen Time Trend</h4>
            <p className="text-sm text-gray-600 mb-1">
              Equation: {trendAnalysis.screenTimeTrendRegression.equation}
            </p>
            <p className="text-sm text-gray-600 mb-1">
              R² = {trendAnalysis.screenTimeTrendRegression.rSquared.toFixed(3)}
            </p>
            <p className="text-sm text-gray-600">
              {trendAnalysis.screenTimeTrendRegression.slope > 0 ? 'Increasing' : 
               trendAnalysis.screenTimeTrendRegression.slope < 0 ? 'Decreasing' : 'Stable'} trend
            </p>
          </div>
        </div>
      </div>

      {/* Data Quality */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Data Quality Assessment</h3>
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-600">Completeness</p>
              <div className="flex items-center mt-1">
                <div className="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                  <div 
                    className="bg-blue-500 h-2 rounded-full" 
                    style={{ width: `${trendAnalysis.dataQuality.completeness}%` }}
                  ></div>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {trendAnalysis.dataQuality.completeness}%
                </span>
              </div>
            </div>
            
            <div>
              <p className="text-sm font-medium text-gray-600">Consistency</p>
              <div className="flex items-center mt-1">
                <div className="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                  <div 
                    className="bg-green-500 h-2 rounded-full" 
                    style={{ width: `${trendAnalysis.dataQuality.consistency}%` }}
                  ></div>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {trendAnalysis.dataQuality.consistency}%
                </span>
              </div>
            </div>
            
            <div>
              <p className="text-sm font-medium text-gray-600">Recency</p>
              <div className="flex items-center mt-1">
                <div className="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                  <div 
                    className="bg-purple-500 h-2 rounded-full" 
                    style={{ width: `${trendAnalysis.dataQuality.recency}%` }}
                  ></div>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {trendAnalysis.dataQuality.recency}%
                </span>
              </div>
            </div>
          </div>
          
          <div className="mt-3 text-sm text-gray-600">
            <p>
              Higher data quality scores improve the accuracy of trend analysis and predictions. 
              Regular data entry helps maintain high quality scores.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrendAnalysisPanel;