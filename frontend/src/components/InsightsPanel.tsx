import React, { useState, useEffect } from 'react';
import { Insight, CorrelationAnalysis, PatternDetection } from '../types';
import { InsightService } from '../services/api';

interface InsightsPanelProps {
  className?: string;
  autoRefresh?: boolean;
  refreshInterval?: number; // in milliseconds
}

const InsightsPanel: React.FC<InsightsPanelProps> = ({ 
  className = '', 
  autoRefresh = false, 
  refreshInterval = 300000 // 5 minutes
}) => {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [correlationData, setCorrelationData] = useState<CorrelationAnalysis | null>(null);
  const [patterns, setPatterns] = useState<PatternDetection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const loadInsights = async () => {
    try {
      setError(null);
      const [insightsData, correlationAnalysis] = await Promise.all([
        InsightService.getInsights({ limit: 10 }),
        InsightService.getCorrelationAnalysis(30)
      ]);
      
      setInsights(insightsData);
      setCorrelationData(correlationAnalysis.correlation);
      setPatterns(correlationAnalysis.patterns);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load insights');
    } finally {
      setLoading(false);
    }
  };

  const generateNewInsights = async () => {
    try {
      setGenerating(true);
      setError(null);
      
      const result = await InsightService.generateInsights(30);
      setInsights(result.insights);
      setCorrelationData(result.correlationData);
      setPatterns(result.patterns);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate insights');
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, []);

  useEffect(() => {
    if (autoRefresh && refreshInterval > 0) {
      const interval = setInterval(loadInsights, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, refreshInterval]);

  const getSeverityColor = (severity: 'info' | 'warning' | 'critical') => {
    switch (severity) {
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'warning':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'info':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getSeverityIcon = (severity: 'info' | 'warning' | 'critical') => {
    switch (severity) {
      case 'critical':
        return '⚠️';
      case 'warning':
        return '⚡';
      case 'info':
        return '💡';
      default:
        return 'ℹ️';
    }
  };

  const getTypeIcon = (type: 'pattern' | 'correlation' | 'trend') => {
    switch (type) {
      case 'pattern':
        return '🔍';
      case 'correlation':
        return '📊';
      case 'trend':
        return '📈';
      default:
        return '📋';
    }
  };

  const formatCorrelationStrength = (coefficient: number) => {
    const abs = Math.abs(coefficient);
    if (abs >= 0.7) return 'Strong';
    if (abs >= 0.5) return 'Moderate';
    if (abs >= 0.3) return 'Weak';
    return 'Very Weak';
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

  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">📊 Insights & Analysis</h2>
        <button
          onClick={generateNewInsights}
          disabled={generating}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {generating ? '🔄 Generating...' : '🔄 Refresh Insights'}
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600">❌ {error}</p>
        </div>
      )}

      {/* Correlation Summary */}
      {correlationData && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">📈 Correlation Analysis</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {correlationData.coefficient.toFixed(3)}
              </div>
              <div className="text-sm text-gray-600">Correlation Coefficient</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {formatCorrelationStrength(correlationData.coefficient)}
              </div>
              <div className="text-sm text-gray-600">Strength</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {correlationData.dataPoints}
              </div>
              <div className="text-sm text-gray-600">Data Points</div>
            </div>
          </div>
          <div className="mt-3 text-sm text-gray-600">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              correlationData.significance === 'high' ? 'bg-green-100 text-green-800' :
              correlationData.significance === 'medium' ? 'bg-yellow-100 text-yellow-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {correlationData.significance.toUpperCase()} SIGNIFICANCE
            </span>
          </div>
        </div>
      )}

      {/* Insights List */}
      <div className="space-y-4">
        {insights.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <div className="text-4xl mb-2">🤔</div>
            <p>No insights available yet.</p>
            <p className="text-sm">Add more mood and screen time data to generate insights.</p>
          </div>
        ) : (
          insights.map((insight) => (
            <div
              key={insight.id}
              className={`border rounded-lg p-4 ${getSeverityColor(insight.severity)}`}
            >
              <div className="flex items-start space-x-3">
                <div className="text-2xl">
                  {getSeverityIcon(insight.severity)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-lg">{getTypeIcon(insight.type)}</span>
                    <h3 className="font-semibold text-lg">{insight.title}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      insight.type === 'correlation' ? 'bg-blue-100 text-blue-800' :
                      insight.type === 'pattern' ? 'bg-green-100 text-green-800' :
                      'bg-purple-100 text-purple-800'
                    }`}>
                      {insight.type.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-gray-700 mb-3">{insight.description}</p>
                  <details className="text-sm">
                    <summary className="cursor-pointer text-gray-600 hover:text-gray-800">
                      📊 View Data Support
                    </summary>
                    <div className="mt-2 p-3 bg-white bg-opacity-50 rounded border">
                      <p className="text-gray-600">{insight.dataSupport}</p>
                    </div>
                  </details>
                  <div className="mt-3 text-xs text-gray-500">
                    Generated: {new Date(insight.generatedAt).toLocaleDateString()} at{' '}
                    {new Date(insight.generatedAt).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Patterns Summary */}
      {patterns.length > 0 && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">🔍 Detected Patterns</h3>
          <div className="space-y-2">
            {patterns.map((pattern, index) => (
              <div key={index} className="flex items-center justify-between p-2 bg-white rounded border">
                <div className="flex-1">
                  <span className="font-medium">{pattern.description}</span>
                </div>
                <div className="text-sm text-gray-600">
                  Strength: {(pattern.strength * 100).toFixed(1)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default InsightsPanel;