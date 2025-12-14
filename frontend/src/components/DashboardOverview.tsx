import React, { useState, useEffect } from 'react';
import { ChartDataPoint } from '../types';
import { MoodService, ScreenTimeService, InsightService, RecommendationService } from '../services/api';
import WellnessIndicator from './WellnessIndicator';
import MoodScreenTimeLineChart from './MoodScreenTimeLineChart';
import { getLastNDaysRange } from '../utils/chartUtils';

interface DashboardMetrics {
  totalMoodEntries: number;
  averageMood: number;
  totalScreenTime: number;
  averageScreenTime: number;
  insightsCount: number;
  recommendationsCount: number;
  correlationStrength: number;
  lastEntryDate: string | null;
}

const DashboardOverview: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [recentData, setRecentData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const dateRange = getLastNDaysRange(7); // Last 7 days for overview

      // Fetch all data in parallel
      const [moodEntries, screenTimeEntries, insights, recommendations] = await Promise.all([
        MoodService.getMoodEntries({ startDate: dateRange.startDate, endDate: dateRange.endDate }),
        ScreenTimeService.getScreenTimeEntries({ startDate: dateRange.startDate, endDate: dateRange.endDate }),
        InsightService.getInsights({ limit: 5 }),
        RecommendationService.getRecommendations({ limit: 5 })
      ]);

      // Calculate metrics
      const totalMoodEntries = moodEntries.length;
      const averageMood = totalMoodEntries > 0 
        ? moodEntries.reduce((sum, entry) => sum + entry.moodScore, 0) / totalMoodEntries 
        : 0;

      const totalScreenTime = screenTimeEntries.reduce((sum, entry) => sum + entry.totalMinutes, 0);
      const averageScreenTime = screenTimeEntries.length > 0 
        ? totalScreenTime / screenTimeEntries.length 
        : 0;

      // Calculate correlation (simple version)
      let correlationStrength = 0;
      if (moodEntries.length > 1 && screenTimeEntries.length > 1) {
        // Create combined data for correlation
        const combinedData: ChartDataPoint[] = [];
        const moodByDate = new Map(moodEntries.map(entry => [
          new Date(entry.date).toISOString().split('T')[0],
          entry
        ]));
        const screenTimeByDate = new Map(screenTimeEntries.map(entry => [
          new Date(entry.date).toISOString().split('T')[0],
          entry
        ]));

        // Get matching dates
        moodEntries.forEach(moodEntry => {
          const date = new Date(moodEntry.date).toISOString().split('T')[0];
          const screenTimeEntry = screenTimeByDate.get(date);
          if (screenTimeEntry) {
            combinedData.push({
              date,
              moodScore: moodEntry.moodScore,
              screenTime: screenTimeEntry.totalMinutes,
            });
          }
        });

        if (combinedData.length > 1) {
          // Simple correlation calculation
          const n = combinedData.length;
          const sumX = combinedData.reduce((sum, d) => sum + d.moodScore, 0);
          const sumY = combinedData.reduce((sum, d) => sum + d.screenTime, 0);
          const sumXY = combinedData.reduce((sum, d) => sum + (d.moodScore * d.screenTime), 0);
          const sumX2 = combinedData.reduce((sum, d) => sum + (d.moodScore * d.moodScore), 0);
          const sumY2 = combinedData.reduce((sum, d) => sum + (d.screenTime * d.screenTime), 0);

          const numerator = (n * sumXY) - (sumX * sumY);
          const denominator = Math.sqrt(((n * sumX2) - (sumX * sumX)) * ((n * sumY2) - (sumY * sumY)));
          
          if (denominator !== 0) {
            correlationStrength = numerator / denominator;
          }
        }

        setRecentData(combinedData);
      }

      const lastEntryDate = moodEntries.length > 0 
        ? moodEntries[moodEntries.length - 1].date 
        : null;

      setMetrics({
        totalMoodEntries,
        averageMood,
        totalScreenTime,
        averageScreenTime,
        insightsCount: insights.length,
        recommendationsCount: recommendations.length,
        correlationStrength,
        lastEntryDate
      });

    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const formatScreenTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const getCorrelationDescription = (correlation: number): string => {
    const abs = Math.abs(correlation);
    if (abs >= 0.7) return 'Strong';
    if (abs >= 0.4) return 'Moderate';
    if (abs >= 0.2) return 'Weak';
    return 'None';
  };

  const getCorrelationColor = (correlation: number): string => {
    const abs = Math.abs(correlation);
    if (abs >= 0.7) return 'text-red-600';
    if (abs >= 0.4) return 'text-orange-600';
    if (abs >= 0.2) return 'text-yellow-600';
    return 'text-gray-600';
  };

  if (loading) {
    return (
      <div className="dashboard-overview loading">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-overview error">
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h3>Error Loading Dashboard</h3>
          <p>{error}</p>
          <button onClick={loadDashboardData} className="retry-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="dashboard-overview empty">
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <h3>Welcome to Your Mental Wellbeing Dashboard</h3>
          <p>Start by adding your first mood entry and screen time data to see insights.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-overview">
      <div className="dashboard-header">
        <h1>Mental Wellbeing Dashboard</h1>
        <p className="dashboard-description">
          Your comprehensive view of mental health and digital wellness patterns
        </p>
      </div>

      {/* Wellness Indicator */}
      <div className="wellness-section">
        <WellnessIndicator />
      </div>

      {/* Key Metrics Grid */}
      <div className="metrics-grid">
        <div className="metric-card mood-metric">
          <div className="metric-icon">😊</div>
          <div className="metric-content">
            <h3>Average Mood</h3>
            <div className="metric-value">
              {metrics.averageMood.toFixed(1)}<span className="metric-unit">/10</span>
            </div>
            <div className="metric-subtitle">
              {metrics.totalMoodEntries} entries this week
            </div>
          </div>
        </div>

        <div className="metric-card screentime-metric">
          <div className="metric-icon">📱</div>
          <div className="metric-content">
            <h3>Daily Screen Time</h3>
            <div className="metric-value">
              {formatScreenTime(metrics.averageScreenTime)}
            </div>
            <div className="metric-subtitle">
              {formatScreenTime(metrics.totalScreenTime)} total this week
            </div>
          </div>
        </div>

        <div className="metric-card correlation-metric">
          <div className="metric-icon">📊</div>
          <div className="metric-content">
            <h3>Correlation</h3>
            <div className={`metric-value ${getCorrelationColor(metrics.correlationStrength)}`}>
              {getCorrelationDescription(metrics.correlationStrength)}
            </div>
            <div className="metric-subtitle">
              Mood vs Screen Time ({metrics.correlationStrength.toFixed(2)})
            </div>
          </div>
        </div>

        <div className="metric-card insights-metric">
          <div className="metric-icon">💡</div>
          <div className="metric-content">
            <h3>Active Insights</h3>
            <div className="metric-value">
              {metrics.insightsCount}
            </div>
            <div className="metric-subtitle">
              {metrics.recommendationsCount} recommendations available
            </div>
          </div>
        </div>
      </div>

      {/* Recent Trend Chart */}
      {recentData.length > 0 && (
        <div className="trend-section">
          <h2>7-Day Trend</h2>
          <div className="chart-container">
            <MoodScreenTimeLineChart
              data={recentData}
              loading={false}
              error={undefined}
              height={300}
            />
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="quick-actions">
        <h2>Quick Actions</h2>
        <div className="actions-grid">
          <button className="action-card" onClick={() => window.location.hash = '#mood'}>
            <div className="action-icon">😊</div>
            <div className="action-content">
              <h3>Log Mood</h3>
              <p>Record your current mood</p>
            </div>
          </button>

          <button className="action-card" onClick={() => window.location.hash = '#screentime'}>
            <div className="action-icon">📱</div>
            <div className="action-content">
              <h3>Log Screen Time</h3>
              <p>Track your usage today</p>
            </div>
          </button>

          <button className="action-card" onClick={() => window.location.hash = '#insights'}>
            <div className="action-icon">💡</div>
            <div className="action-content">
              <h3>View Insights</h3>
              <p>See your patterns</p>
            </div>
          </button>

          <button className="action-card" onClick={() => window.location.hash = '#recommendations'}>
            <div className="action-icon">🎯</div>
            <div className="action-content">
              <h3>Get Recommendations</h3>
              <p>Improve your wellbeing</p>
            </div>
          </button>
        </div>
      </div>

      {/* Last Update Info */}
      {metrics.lastEntryDate && (
        <div className="last-update">
          <p>
            Last mood entry: {new Date(metrics.lastEntryDate).toLocaleDateString()}
          </p>
        </div>
      )}

      <style jsx>{`
        .dashboard-overview {
          max-width: 1400px;
          margin: 0 auto;
          padding: var(--spacing-2xl);
          background: var(--bg-secondary);
          min-height: 100vh;
        }

        .dashboard-header {
          text-align: center;
          margin-bottom: var(--spacing-2xl);
        }

        .dashboard-header h1 {
          margin: 0 0 var(--spacing-sm) 0;
          color: var(--text-primary);
          font-size: var(--font-size-3xl);
          font-weight: 700;
        }

        .dashboard-description {
          margin: 0;
          color: var(--text-secondary);
          font-size: var(--font-size-lg);
          max-width: 600px;
          margin: 0 auto;
          line-height: 1.6;
        }

        .wellness-section {
          display: flex;
          justify-content: center;
          margin-bottom: var(--spacing-2xl);
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: var(--spacing-xl);
          margin-bottom: var(--spacing-2xl);
        }

        .metric-card {
          background: var(--card-bg);
          border-radius: 12px;
          padding: var(--spacing-xl);
          box-shadow: var(--shadow-md);
          border: 1px solid var(--card-border);
          display: flex;
          align-items: center;
          gap: var(--spacing-lg);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .metric-card:hover {
          transform: translateY(-2px);
          box-shadow: var(--shadow-lg);
        }

        .metric-icon {
          font-size: 2.5rem;
          flex-shrink: 0;
        }

        .metric-content {
          flex: 1;
        }

        .metric-content h3 {
          margin: 0 0 var(--spacing-xs) 0;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .metric-value {
          margin: 0 0 var(--spacing-xs) 0;
          color: var(--text-primary);
          font-size: var(--font-size-2xl);
          font-weight: 700;
          line-height: 1;
        }

        .metric-unit {
          font-size: var(--font-size-lg);
          color: var(--text-secondary);
          font-weight: 400;
        }

        .metric-subtitle {
          margin: 0;
          color: var(--text-tertiary);
          font-size: var(--font-size-xs);
        }

        .trend-section {
          margin-bottom: var(--spacing-2xl);
        }

        .trend-section h2 {
          margin: 0 0 var(--spacing-lg) 0;
          color: var(--text-primary);
          font-size: var(--font-size-xl);
          font-weight: 600;
          text-align: center;
        }

        .chart-container {
          background: var(--card-bg);
          border-radius: 12px;
          padding: var(--spacing-xl);
          box-shadow: var(--shadow-md);
          border: 1px solid var(--card-border);
        }

        .quick-actions {
          margin-bottom: var(--spacing-2xl);
        }

        .quick-actions h2 {
          margin: 0 0 var(--spacing-lg) 0;
          color: var(--text-primary);
          font-size: var(--font-size-xl);
          font-weight: 600;
          text-align: center;
        }

        .actions-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: var(--spacing-lg);
        }

        .action-card {
          background: var(--card-bg);
          border: 1px solid var(--card-border);
          border-radius: 12px;
          padding: var(--spacing-lg);
          display: flex;
          align-items: center;
          gap: var(--spacing-md);
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: left;
        }

        .action-card:hover {
          background: var(--color-primary);
          color: var(--text-inverse);
          transform: translateY(-2px);
          box-shadow: var(--shadow-lg);
        }

        .action-icon {
          font-size: 1.5rem;
          flex-shrink: 0;
        }

        .action-content h3 {
          margin: 0 0 var(--spacing-xs) 0;
          font-size: var(--font-size-base);
          font-weight: 600;
        }

        .action-content p {
          margin: 0;
          font-size: var(--font-size-sm);
          opacity: 0.8;
        }

        .last-update {
          text-align: center;
          padding: var(--spacing-lg);
          background: var(--card-bg);
          border-radius: 8px;
          border: 1px solid var(--card-border);
        }

        .last-update p {
          margin: 0;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
        }

        .empty-state {
          text-align: center;
          padding: var(--spacing-2xl);
          color: var(--text-secondary);
        }

        .empty-icon {
          font-size: 4rem;
          margin-bottom: var(--spacing-lg);
        }

        .empty-state h3 {
          margin: 0 0 var(--spacing-md) 0;
          color: var(--text-primary);
          font-size: var(--font-size-xl);
          font-weight: 600;
        }

        .empty-state p {
          margin: 0;
          font-size: var(--font-size-base);
          max-width: 400px;
          margin: 0 auto;
          line-height: 1.5;
        }

        /* Responsive Design */
        @media (max-width: 768px) {
          .dashboard-overview {
            padding: var(--spacing-lg);
          }

          .dashboard-header h1 {
            font-size: var(--font-size-2xl);
          }

          .dashboard-description {
            font-size: var(--font-size-base);
          }

          .metrics-grid {
            grid-template-columns: 1fr;
            gap: var(--spacing-lg);
          }

          .metric-card {
            padding: var(--spacing-lg);
          }

          .metric-icon {
            font-size: 2rem;
          }

          .metric-value {
            font-size: var(--font-size-xl);
          }

          .actions-grid {
            grid-template-columns: 1fr;
          }

          .action-card {
            padding: var(--spacing-md);
          }
        }

        @media (max-width: 480px) {
          .dashboard-overview {
            padding: var(--spacing-md);
          }

          .dashboard-header h1 {
            font-size: var(--font-size-xl);
          }

          .dashboard-description {
            font-size: var(--font-size-sm);
          }

          .metric-card {
            flex-direction: column;
            text-align: center;
            gap: var(--spacing-md);
          }

          .metric-icon {
            font-size: 2.5rem;
          }

          .action-card {
            flex-direction: column;
            text-align: center;
          }

          .action-icon {
            font-size: 2rem;
          }
        }
      `}</style>
    </div>
  );
};

export default DashboardOverview;