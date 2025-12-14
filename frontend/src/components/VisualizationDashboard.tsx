import React, { useState, useEffect } from 'react';
import { ChartDataPoint, DateRange } from '../types';
import { MoodService, ScreenTimeService } from '../services/api';
import { getLastNDaysRange } from '../utils/chartUtils';
import DateRangeSelector from './DateRangeSelector';
import MoodScreenTimeLineChart from './MoodScreenTimeLineChart';
import WeeklyHeatmap from './WeeklyHeatmap';
import MoodScreenTimeScatterPlot from './MoodScreenTimeScatterPlot';
import WellnessIndicator from './WellnessIndicator';

const VisualizationDashboard: React.FC = () => {
  const [data, setData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<DateRange>(getLastNDaysRange(30));

  // Fetch data when date range changes
  useEffect(() => {
    fetchData();
  }, [dateRange]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(undefined);

      // Fetch mood and screen time data in parallel
      const [moodEntries, screenTimeEntries] = await Promise.all([
        MoodService.getMoodEntries({
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        }),
        ScreenTimeService.getScreenTimeEntries({
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        }),
      ]);

      // Combine data by date
      const combinedData: ChartDataPoint[] = [];
      const moodByDate = new Map(moodEntries.map(entry => [
        new Date(entry.date).toISOString().split('T')[0],
        entry
      ]));
      const screenTimeByDate = new Map(screenTimeEntries.map(entry => [
        new Date(entry.date).toISOString().split('T')[0],
        entry
      ]));

      // Get all unique dates from both datasets
      const allDates = new Set([
        ...moodEntries.map(entry => new Date(entry.date).toISOString().split('T')[0]),
        ...screenTimeEntries.map(entry => new Date(entry.date).toISOString().split('T')[0])
      ]);

      // Create combined data points only for dates that have both mood and screen time data
      allDates.forEach(date => {
        const moodEntry = moodByDate.get(date);
        const screenTimeEntry = screenTimeByDate.get(date);

        if (moodEntry && screenTimeEntry) {
          combinedData.push({
            date,
            moodScore: moodEntry.moodScore,
            screenTime: screenTimeEntry.totalMinutes,
          });
        }
      });

      // Sort by date
      combinedData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      setData(combinedData);
    } catch (err) {
      console.error('Error fetching visualization data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleDateRangeChange = (newRange: DateRange) => {
    setDateRange(newRange);
  };

  const handleRefresh = () => {
    fetchData();
  };

  return (
    <div className="visualization-dashboard">
      <div className="dashboard-header">
        <h1>Mental Wellbeing Dashboard</h1>
        <p className="dashboard-description">
          Track your wellness and explore the relationship between your mood and social media usage
        </p>
      </div>

      {/* Wellness Indicator */}
      <div className="wellness-section">
        <WellnessIndicator />
      </div>

      {/* Date Range Controls */}
      <div className="controls-section">
        <DateRangeSelector
          dateRange={dateRange}
          onDateRangeChange={handleDateRangeChange}
        />
        <button 
          onClick={handleRefresh}
          className="refresh-btn"
          disabled={loading}
        >
          {loading ? 'Loading...' : 'Refresh Data'}
        </button>
      </div>

      {/* Data Summary */}
      {!loading && !error && (
        <div className="data-summary">
          <div className="summary-card">
            <h3>Data Points</h3>
            <p className="summary-value">{data.length}</p>
            <p className="summary-label">Days with complete data</p>
          </div>
          <div className="summary-card">
            <h3>Date Range</h3>
            <p className="summary-value">
              {new Date(dateRange.startDate).toLocaleDateString()} - {new Date(dateRange.endDate).toLocaleDateString()}
            </p>
            <p className="summary-label">Selected period</p>
          </div>
          {data.length > 0 && (
            <>
              <div className="summary-card">
                <h3>Avg Mood</h3>
                <p className="summary-value">
                  {(data.reduce((sum, d) => sum + d.moodScore, 0) / data.length).toFixed(1)}/10
                </p>
                <p className="summary-label">Average mood score</p>
              </div>
              <div className="summary-card">
                <h3>Avg Screen Time</h3>
                <p className="summary-value">
                  {Math.round(data.reduce((sum, d) => sum + d.screenTime, 0) / data.length / 60 * 10) / 10}h
                </p>
                <p className="summary-label">Average daily usage</p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Visualizations Grid */}
      <div className="visualizations-grid">
        {/* Line Chart */}
        <div className="visualization-item full-width">
          <MoodScreenTimeLineChart
            data={data}
            loading={loading}
            error={error}
            height={400}
          />
        </div>

        {/* Heatmap */}
        <div className="visualization-item">
          <WeeklyHeatmap
            data={data}
            loading={loading}
            error={error}
            height={350}
          />
        </div>

        {/* Scatter Plot */}
        <div className="visualization-item">
          <MoodScreenTimeScatterPlot
            data={data}
            loading={loading}
            error={error}
            height={400}
          />
        </div>
      </div>

      {/* Help Section */}
      <div className="help-section">
        <h3>Understanding Your Visualizations</h3>
        <div className="help-grid">
          <div className="help-item">
            <h4>Line Chart</h4>
            <p>Shows trends over time. Look for patterns where mood and screen time move together or in opposite directions.</p>
          </div>
          <div className="help-item">
            <h4>Heatmap</h4>
            <p>Reveals weekly patterns. Darker colors indicate higher intensity (combination of low mood and high usage).</p>
          </div>
          <div className="help-item">
            <h4>Scatter Plot</h4>
            <p>Analyzes correlation strength. Points clustered along a line indicate a strong relationship between variables.</p>
          </div>
        </div>
      </div>

      <style>{`
        .visualization-dashboard {
          max-width: 1400px;
          margin: 0 auto;
          padding: var(--spacing-2xl);
          background: var(--bg-secondary);
          min-height: 100vh;
        }

        .wellness-section {
          display: flex;
          justify-content: center;
          margin-bottom: var(--spacing-2xl);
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

        .controls-section {
          display: flex;
          gap: var(--spacing-lg);
          margin-bottom: var(--spacing-2xl);
          align-items: flex-start;
          flex-wrap: wrap;
        }

        .refresh-btn {
          padding: 0.75rem 1.5rem;
          background: var(--color-primary);
          color: var(--text-inverse);
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 500;
          transition: background-color 0.2s;
          white-space: nowrap;
          min-height: 44px;
        }

        .refresh-btn:hover:not(:disabled) {
          background: var(--color-primary-hover);
        }

        .refresh-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .data-summary {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: var(--spacing-lg);
          margin-bottom: var(--spacing-2xl);
        }

        .summary-card {
          background: var(--card-bg);
          padding: var(--spacing-xl);
          border-radius: 8px;
          box-shadow: var(--shadow-md);
          border: 1px solid var(--card-border);
          text-align: center;
        }

        .summary-card h3 {
          margin: 0 0 var(--spacing-sm) 0;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .summary-value {
          margin: 0 0 var(--spacing-xs) 0;
          color: var(--text-primary);
          font-size: var(--font-size-2xl);
          font-weight: 700;
        }

        .summary-label {
          margin: 0;
          color: var(--text-tertiary);
          font-size: var(--font-size-xs);
        }

        .visualizations-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-2xl);
          margin-bottom: var(--spacing-2xl);
        }

        .visualization-item {
          min-height: 400px;
        }

        .visualization-item.full-width {
          grid-column: 1 / -1;
        }

        .help-section {
          background: var(--card-bg);
          padding: var(--spacing-2xl);
          border-radius: 8px;
          box-shadow: var(--shadow-md);
          border: 1px solid var(--card-border);
        }

        .help-section h3 {
          margin: 0 0 var(--spacing-xl) 0;
          color: var(--text-primary);
          font-size: var(--font-size-xl);
          font-weight: 600;
          text-align: center;
        }

        .help-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: var(--spacing-xl);
        }

        .help-item h4 {
          margin: 0 0 var(--spacing-sm) 0;
          color: var(--text-primary);
          font-size: var(--font-size-base);
          font-weight: 600;
        }

        .help-item p {
          margin: 0;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
          line-height: 1.5;
        }

        /* Tablet responsive design (768px - 1023px) */
        @media (max-width: 1023px) and (min-width: 768px) {
          .visualization-dashboard {
            padding: var(--spacing-xl);
          }
          
          .dashboard-header h1 {
            font-size: var(--font-size-2xl);
          }
          
          .dashboard-description {
            font-size: var(--font-size-base);
          }
          
          .visualizations-grid {
            grid-template-columns: 1fr;
            gap: var(--spacing-xl);
          }
          
          .visualization-item.full-width {
            grid-column: 1;
          }
          
          .data-summary {
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          }
          
          .help-grid {
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          }
        }

        /* Mobile responsive design (481px - 767px) */
        @media (max-width: 767px) and (min-width: 481px) {
          .visualization-dashboard {
            padding: var(--spacing-lg);
          }
          
          .dashboard-header h1 {
            font-size: var(--font-size-xl);
          }
          
          .dashboard-description {
            font-size: var(--font-size-base);
          }
          
          .controls-section {
            flex-direction: column;
            gap: var(--spacing-md);
          }
          
          .data-summary {
            grid-template-columns: 1fr 1fr;
            gap: var(--spacing-md);
          }
          
          .summary-card {
            padding: var(--spacing-lg);
          }
          
          .summary-value {
            font-size: var(--font-size-xl);
          }
          
          .visualizations-grid {
            grid-template-columns: 1fr;
            gap: var(--spacing-lg);
          }
          
          .visualization-item {
            min-height: 300px;
          }
          
          .help-section {
            padding: var(--spacing-lg);
          }
          
          .help-grid {
            grid-template-columns: 1fr;
            gap: var(--spacing-lg);
          }
        }

        /* Small mobile responsive design (320px - 480px) */
        @media (max-width: 480px) {
          .visualization-dashboard {
            padding: var(--spacing-md);
          }
          
          .dashboard-header {
            margin-bottom: var(--spacing-lg);
          }
          
          .dashboard-header h1 {
            font-size: var(--font-size-lg);
            margin-bottom: var(--spacing-xs);
          }
          
          .dashboard-description {
            font-size: var(--font-size-sm);
          }
          
          .wellness-section {
            margin-bottom: var(--spacing-lg);
          }
          
          .controls-section {
            flex-direction: column;
            gap: var(--spacing-sm);
            margin-bottom: var(--spacing-lg);
          }
          
          .refresh-btn {
            width: 100%;
            padding: var(--spacing-md) var(--spacing-lg);
            min-height: 48px; /* Enhanced touch target */
          }
          
          .data-summary {
            grid-template-columns: 1fr;
            gap: var(--spacing-sm);
            margin-bottom: var(--spacing-lg);
          }
          
          .summary-card {
            padding: var(--spacing-md);
          }
          
          .summary-card h3 {
            font-size: var(--font-size-xs);
          }
          
          .summary-value {
            font-size: var(--font-size-lg);
          }
          
          .summary-label {
            font-size: 0.6875rem;
          }
          
          .visualizations-grid {
            grid-template-columns: 1fr;
            gap: var(--spacing-md);
            margin-bottom: var(--spacing-lg);
          }
          
          .visualization-item {
            min-height: 250px;
          }
          
          .help-section {
            padding: var(--spacing-md);
          }
          
          .help-section h3 {
            font-size: var(--font-size-base);
            margin-bottom: var(--spacing-md);
          }
          
          .help-grid {
            grid-template-columns: 1fr;
            gap: var(--spacing-md);
          }
          
          .help-item h4 {
            font-size: var(--font-size-sm);
          }
          
          .help-item p {
            font-size: var(--font-size-xs);
          }
        }

        /* Extra small mobile (below 320px) */
        @media (max-width: 319px) {
          .visualization-dashboard {
            padding: var(--spacing-sm);
          }
          
          .dashboard-header h1 {
            font-size: var(--font-size-base);
          }
          
          .dashboard-description {
            font-size: var(--font-size-xs);
          }
          
          .summary-card {
            padding: var(--spacing-sm);
          }
          
          .visualization-item {
            min-height: 200px;
          }
        }

        /* Touch-friendly enhancements */
        @media (hover: none) and (pointer: coarse) {
          .refresh-btn {
            min-height: 48px;
            padding: var(--spacing-md) var(--spacing-xl);
          }
          
          .refresh-btn:active {
            background: var(--active-bg);
            transform: scale(0.98);
            transition: all 0.1s ease;
          }
        }

        /* Landscape orientation for mobile */
        @media (max-width: 767px) and (orientation: landscape) {
          .visualization-dashboard {
            padding: var(--spacing-md) var(--spacing-lg);
          }
          
          .dashboard-header {
            margin-bottom: var(--spacing-lg);
          }
          
          .dashboard-header h1 {
            font-size: var(--font-size-xl);
          }
          
          .data-summary {
            grid-template-columns: repeat(4, 1fr);
            gap: var(--spacing-sm);
          }
          
          .summary-card {
            padding: var(--spacing-sm);
          }
          
          .summary-value {
            font-size: var(--font-size-base);
          }
          
          .visualization-item {
            min-height: 250px;
          }
        }

        /* Print styles */
        @media print {
          .visualization-dashboard {
            background: white;
            padding: 0;
          }
          
          .controls-section {
            display: none;
          }
          
          .help-section {
            page-break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
};

export default VisualizationDashboard;