import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { ChartDataPoint } from '../types';
import { MOOD_COLORS, CHART_COLORS, formatChartDate, formatScreenTime } from '../utils/chartUtils';
import { useScreenSize } from './ResponsiveContainer';

interface MoodScreenTimeLineChartProps {
  data: ChartDataPoint[];
  loading?: boolean;
  error?: string;
  height?: number;
}

const MoodScreenTimeLineChart: React.FC<MoodScreenTimeLineChartProps> = ({
  data,
  loading = false,
  error,
  height = 400,
}) => {
  const screenSize = useScreenSize();
  // Format data for the chart
  const chartData = data.map(point => ({
    ...point,
    formattedDate: formatChartDate(point.date),
    // Convert screen time from minutes to hours for better readability
    screenTimeHours: Math.round((point.screenTime / 60) * 10) / 10,
  }));

  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const moodData = payload.find((p: any) => p.dataKey === 'moodScore');
      const screenTimeData = payload.find((p: any) => p.dataKey === 'screenTimeHours');
      
      return (
        <div className="custom-tooltip">
          <p className="tooltip-label">{label}</p>
          {moodData && (
            <p className="tooltip-mood">
              <span className="tooltip-indicator" style={{ backgroundColor: moodData.color }}></span>
              Mood Score: {moodData.value}/10
            </p>
          )}
          {screenTimeData && (
            <p className="tooltip-screentime">
              <span className="tooltip-indicator" style={{ backgroundColor: screenTimeData.color }}></span>
              Screen Time: {formatScreenTime(screenTimeData.payload.screenTime)}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="chart-container loading">
        <div className="loading-spinner"></div>
        <p>Loading chart data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="chart-container error">
        <p className="error-message">Error loading chart: {error}</p>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="chart-container empty">
        <p className="empty-message">No data available for the selected time period</p>
      </div>
    );
  }

  // Responsive chart configuration
  const getChartConfig = () => {
    const baseConfig = {
      margin: { top: 20, right: 30, left: 20, bottom: 20 },
      fontSize: 12,
      strokeWidth: 3,
      dotRadius: 4,
      activeDotRadius: 6,
    };

    if (screenSize.isMobile) {
      return {
        ...baseConfig,
        margin: { top: 10, right: 15, left: 10, bottom: 30 },
        fontSize: 10,
        strokeWidth: 2,
        dotRadius: 3,
        activeDotRadius: 5,
      };
    }

    if (screenSize.isTablet) {
      return {
        ...baseConfig,
        margin: { top: 15, right: 25, left: 15, bottom: 25 },
        fontSize: 11,
        strokeWidth: 2.5,
        dotRadius: 3.5,
        activeDotRadius: 5.5,
      };
    }

    return baseConfig;
  };

  const chartConfig = getChartConfig();
  const responsiveHeight = screenSize.isMobile ? Math.min(height, 300) : height;

  return (
    <div className={`chart-container ${screenSize.isMobile ? 'mobile' : ''} ${screenSize.isTablet ? 'tablet' : ''}`}>
      <div className="chart-header">
        <h3>
          {screenSize.isMobile ? 'Mood vs Screen Time' : 'Mood vs Screen Time Correlation'}
        </h3>
        {!screenSize.isMobile && (
          <p className="chart-description">
            Track how your daily mood correlates with social media usage over time
          </p>
        )}
      </div>
      
      <ResponsiveContainer width="100%" height={responsiveHeight}>
        <LineChart
          data={chartData}
          margin={chartConfig.margin}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis 
            dataKey="formattedDate" 
            stroke={CHART_COLORS.text}
            fontSize={chartConfig.fontSize}
            tick={{ fontSize: chartConfig.fontSize }}
            interval={screenSize.isMobile ? 'preserveStartEnd' : 0}
            angle={screenSize.isMobile ? -45 : 0}
            textAnchor={screenSize.isMobile ? 'end' : 'middle'}
            height={screenSize.isMobile ? 60 : 30}
          />
          <YAxis 
            yAxisId="mood"
            domain={[1, 10]}
            stroke={CHART_COLORS.text}
            fontSize={chartConfig.fontSize}
            tick={{ fontSize: chartConfig.fontSize }}
            label={!screenSize.isMobile ? { value: 'Mood Score', angle: -90, position: 'insideLeft' } : undefined}
            width={screenSize.isMobile ? 30 : 60}
          />
          {!screenSize.isMobile && (
            <YAxis 
              yAxisId="screentime"
              orientation="right"
              stroke={CHART_COLORS.text}
              fontSize={chartConfig.fontSize}
              tick={{ fontSize: chartConfig.fontSize }}
              label={{ value: 'Screen Time (hours)', angle: 90, position: 'insideRight' }}
              width={60}
            />
          )}
          <Tooltip content={<CustomTooltip />} />
          {!screenSize.isMobile && <Legend />}
          
          {/* Reference lines for mood categories - hide on mobile for clarity */}
          {!screenSize.isMobile && (
            <>
              <ReferenceLine yAxisId="mood" y={7} stroke={MOOD_COLORS.positive} strokeDasharray="2 2" />
              <ReferenceLine yAxisId="mood" y={4} stroke={MOOD_COLORS.neutral} strokeDasharray="2 2" />
            </>
          )}
          
          <Line
            yAxisId="mood"
            type="monotone"
            dataKey="moodScore"
            stroke={MOOD_COLORS.positive}
            strokeWidth={chartConfig.strokeWidth}
            dot={{ fill: MOOD_COLORS.positive, strokeWidth: 2, r: chartConfig.dotRadius }}
            activeDot={{ r: chartConfig.activeDotRadius, stroke: MOOD_COLORS.positive, strokeWidth: 2 }}
            name="Mood Score"
          />
          <Line
            yAxisId={screenSize.isMobile ? "mood" : "screentime"}
            type="monotone"
            dataKey="screenTimeHours"
            stroke={CHART_COLORS.screenTime}
            strokeWidth={chartConfig.strokeWidth}
            dot={{ fill: CHART_COLORS.screenTime, strokeWidth: 2, r: chartConfig.dotRadius }}
            activeDot={{ r: chartConfig.activeDotRadius, stroke: CHART_COLORS.screenTime, strokeWidth: 2 }}
            name="Screen Time (hours)"
            hide={screenSize.isMobile} // Hide screen time line on mobile for simplicity
          />
        </LineChart>
      </ResponsiveContainer>

      <style>{`
        .chart-container {
          background: var(--card-bg);
          border-radius: 8px;
          padding: var(--spacing-xl);
          box-shadow: var(--shadow-md);
          border: 1px solid var(--card-border);
          width: 100%;
          overflow: hidden;
        }

        .chart-header {
          margin-bottom: var(--spacing-lg);
        }

        .chart-header h3 {
          margin: 0 0 var(--spacing-sm) 0;
          color: var(--text-primary);
          font-size: var(--font-size-xl);
          font-weight: 600;
        }

        .chart-description {
          margin: 0;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
          line-height: 1.5;
        }

        .loading, .error, .empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: ${responsiveHeight}px;
          color: var(--text-secondary);
        }

        .loading-spinner {
          width: 40px;
          height: 40px;
          border: 3px solid var(--border-primary);
          border-top: 3px solid var(--color-primary);
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: var(--spacing-lg);
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .error-message {
          color: var(--border-error);
          font-weight: 500;
        }

        .empty-message {
          font-style: italic;
        }

        .custom-tooltip {
          background: var(--card-bg);
          border: 1px solid var(--card-border);
          border-radius: 6px;
          padding: var(--spacing-md);
          box-shadow: var(--shadow-lg);
          max-width: 250px;
        }

        .tooltip-label {
          font-weight: 600;
          margin: 0 0 var(--spacing-sm) 0;
          color: var(--text-primary);
          font-size: var(--font-size-sm);
        }

        .tooltip-mood, .tooltip-screentime {
          margin: var(--spacing-xs) 0;
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
          font-size: var(--font-size-xs);
          color: var(--text-secondary);
        }

        .tooltip-indicator {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        /* Mobile responsive styles */
        .chart-container.mobile {
          padding: var(--spacing-md);
          border-radius: 6px;
        }

        .chart-container.mobile .chart-header {
          margin-bottom: var(--spacing-md);
        }

        .chart-container.mobile .chart-header h3 {
          font-size: var(--font-size-lg);
          text-align: center;
        }

        .chart-container.mobile .custom-tooltip {
          padding: var(--spacing-sm);
          max-width: 200px;
        }

        .chart-container.mobile .tooltip-label {
          font-size: var(--font-size-xs);
        }

        .chart-container.mobile .tooltip-mood,
        .chart-container.mobile .tooltip-screentime {
          font-size: 0.6875rem;
        }

        .chart-container.mobile .tooltip-indicator {
          width: 8px;
          height: 8px;
        }

        /* Tablet responsive styles */
        .chart-container.tablet {
          padding: var(--spacing-lg);
        }

        .chart-container.tablet .chart-header h3 {
          font-size: var(--font-size-lg);
        }

        /* Touch-friendly enhancements */
        @media (hover: none) and (pointer: coarse) {
          .chart-container {
            /* Ensure chart is touch-scrollable if needed */
            -webkit-overflow-scrolling: touch;
          }
        }

        /* Landscape orientation adjustments for mobile */
        @media (max-width: 767px) and (orientation: landscape) {
          .chart-container.mobile {
            padding: var(--spacing-sm) var(--spacing-md);
          }
          
          .chart-container.mobile .chart-header {
            margin-bottom: var(--spacing-sm);
          }
        }

        /* Print styles */
        @media print {
          .chart-container {
            break-inside: avoid;
            box-shadow: none;
            border: 1px solid #000;
          }
          
          .chart-header h3 {
            color: #000 !important;
          }
          
          .chart-description {
            color: #333 !important;
          }
        }
      `}</style>
    </div>
  );
};

export default MoodScreenTimeLineChart;