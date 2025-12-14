import React, { useState, useEffect } from 'react';
import { WellnessScore } from '../types';
import { WellnessService } from '../services/api';
import './WellnessIndicator.css';

interface WellnessIndicatorProps {
  className?: string;
}

export const WellnessIndicator: React.FC<WellnessIndicatorProps> = ({ className }) => {
  const [wellnessData, setWellnessData] = useState<WellnessScore | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadWellnessData();
  }, []);

  const loadWellnessData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await WellnessService.getWellnessScore();
      setWellnessData(data);
    } catch (err) {
      console.error('Failed to load wellness data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load wellness data');
    } finally {
      setLoading(false);
    }
  };

  const getWellnessColor = (level: string): string => {
    switch (level) {
      case 'excellent': return '#22c55e'; // green
      case 'good': return '#84cc16'; // lime
      case 'fair': return '#f59e0b'; // amber
      case 'poor': return '#ef4444'; // red
      default: return '#6b7280'; // gray
    }
  };

  const getWellnessIcon = (level: string): string => {
    switch (level) {
      case 'excellent': return '🌟';
      case 'good': return '😊';
      case 'fair': return '😐';
      case 'poor': return '😟';
      default: return '❓';
    }
  };

  const getTrendIcon = (trend: string): string => {
    switch (trend) {
      case 'improving': return '📈';
      case 'declining': return '📉';
      case 'stable': return '➡️';
      default: return '➡️';
    }
  };

  const getTrendColor = (trend: string): string => {
    switch (trend) {
      case 'improving': return '#22c55e';
      case 'declining': return '#ef4444';
      case 'stable': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const formatComparison = (comparison: number): string => {
    const abs = Math.abs(comparison);
    const direction = comparison > 0 ? 'higher' : 'lower';
    return `${abs.toFixed(1)}% ${direction} than average`;
  };

  if (loading) {
    return (
      <div className={`wellness-indicator ${className || ''}`}>
        <div className="wellness-card">
          <div className="wellness-loading">
            <div className="loading-spinner"></div>
            <p>Calculating wellness score...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`wellness-indicator ${className || ''}`}>
        <div className="wellness-card error">
          <div className="wellness-error">
            <span className="error-icon">⚠️</span>
            <p>{error}</p>
            <button onClick={loadWellnessData} className="retry-btn">
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!wellnessData) {
    return (
      <div className={`wellness-indicator ${className || ''}`}>
        <div className="wellness-card">
          <div className="wellness-empty">
            <span className="empty-icon">📊</span>
            <p>No wellness data available</p>
            <p className="empty-subtitle">Start tracking your mood and screen time to see your wellness score</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`wellness-indicator ${className || ''}`}>
      <div className="wellness-card">
        <div className="wellness-header">
          <h3>Today's Wellness</h3>
          <button onClick={loadWellnessData} className="refresh-btn" title="Refresh">
            🔄
          </button>
        </div>

        <div className="wellness-score-section">
          <div className="wellness-score-circle">
            <div 
              className="score-circle"
              style={{ 
                background: `conic-gradient(${getWellnessColor(wellnessData.level)} ${wellnessData.score * 3.6}deg, #e5e7eb 0deg)`
              }}
            >
              <div className="score-inner">
                <span className="score-number">{wellnessData.score}</span>
                <span className="score-icon">{getWellnessIcon(wellnessData.level)}</span>
              </div>
            </div>
          </div>
          
          <div className="wellness-details">
            <div className="wellness-level">
              <span 
                className="level-badge"
                style={{ backgroundColor: getWellnessColor(wellnessData.level) }}
              >
                {wellnessData.level.charAt(0).toUpperCase() + wellnessData.level.slice(1)}
              </span>
            </div>
            
            <div className="wellness-trend">
              <span 
                className="trend-indicator"
                style={{ color: getTrendColor(wellnessData.recentTrend) }}
              >
                {getTrendIcon(wellnessData.recentTrend)} {wellnessData.recentTrend}
              </span>
            </div>
          </div>
        </div>

        <div className="wellness-metrics">
          {wellnessData.todaysMood && (
            <div className="metric">
              <div className="metric-header">
                <span className="metric-icon">😊</span>
                <span className="metric-label">Today's Mood</span>
              </div>
              <div className="metric-value">
                <span className="metric-number">{wellnessData.todaysMood}/10</span>
                {wellnessData.comparisonToAverage.moodComparison !== 0 && (
                  <span className="metric-comparison">
                    {formatComparison(wellnessData.comparisonToAverage.moodComparison)}
                  </span>
                )}
              </div>
            </div>
          )}

          {wellnessData.todaysScreenTime !== undefined && (
            <div className="metric">
              <div className="metric-header">
                <span className="metric-icon">📱</span>
                <span className="metric-label">Screen Time</span>
              </div>
              <div className="metric-value">
                <span className="metric-number">
                  {Math.floor(wellnessData.todaysScreenTime / 60)}h {wellnessData.todaysScreenTime % 60}m
                </span>
                {wellnessData.comparisonToAverage.screenTimeComparison !== 0 && (
                  <span className="metric-comparison">
                    {formatComparison(wellnessData.comparisonToAverage.screenTimeComparison)}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {(!wellnessData.todaysMood || wellnessData.todaysScreenTime === undefined) && (
          <div className="wellness-prompt">
            <p className="prompt-text">
              {!wellnessData.todaysMood && wellnessData.todaysScreenTime === undefined
                ? "Track your mood and screen time today for a complete wellness score"
                : !wellnessData.todaysMood
                ? "Add your mood for today to improve your wellness score"
                : "Add your screen time for today to improve your wellness score"
              }
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default WellnessIndicator;