import React from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { ChartDataPoint } from '../types';
import { getMoodColor, formatScreenTime, formatChartDate } from '../utils/chartUtils';

interface MoodScreenTimeScatterPlotProps {
  data: ChartDataPoint[];
  loading?: boolean;
  error?: string;
  height?: number;
}

const MoodScreenTimeScatterPlot: React.FC<MoodScreenTimeScatterPlotProps> = ({
  data,
  loading = false,
  error,
  height = 400,
}) => {
  // Process data for scatter plot
  const scatterData = data.map(point => ({
    x: point.screenTime, // Screen time in minutes
    y: point.moodScore,
    date: point.date,
    formattedDate: formatChartDate(point.date),
    color: getMoodColor(point.moodScore),
  }));

  // Calculate correlation coefficient
  const calculateCorrelation = (): number => {
    if (data.length < 2) return 0;

    const n = data.length;
    const sumX = data.reduce((sum, point) => sum + point.screenTime, 0);
    const sumY = data.reduce((sum, point) => sum + point.moodScore, 0);
    const sumXY = data.reduce((sum, point) => sum + (point.screenTime * point.moodScore), 0);
    const sumX2 = data.reduce((sum, point) => sum + (point.screenTime * point.screenTime), 0);
    const sumY2 = data.reduce((sum, point) => sum + (point.moodScore * point.moodScore), 0);

    const numerator = (n * sumXY) - (sumX * sumY);
    const denominator = Math.sqrt(((n * sumX2) - (sumX * sumX)) * ((n * sumY2) - (sumY * sumY)));

    return denominator === 0 ? 0 : numerator / denominator;
  };

  const correlation = calculateCorrelation();
  const correlationStrength = Math.abs(correlation);
  const correlationDirection = correlation > 0 ? 'positive' : 'negative';

  // Get correlation interpretation
  const getCorrelationInterpretation = (): string => {
    if (correlationStrength < 0.1) return 'No correlation';
    if (correlationStrength < 0.3) return 'Weak correlation';
    if (correlationStrength < 0.5) return 'Moderate correlation';
    if (correlationStrength < 0.7) return 'Strong correlation';
    return 'Very strong correlation';
  };

  // Custom tooltip component
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="custom-tooltip">
          <p className="tooltip-date">{data.formattedDate}</p>
          <p className="tooltip-mood">
            <span className="tooltip-indicator" style={{ backgroundColor: data.color }}></span>
            Mood Score: {data.y}/10
          </p>
          <p className="tooltip-screentime">
            Screen Time: {formatScreenTime(data.x)}
          </p>
        </div>
      );
    }
    return null;
  };

  // Custom dot component that uses mood-based colors
  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={6}
        fill={payload.color}
        stroke="white"
        strokeWidth={2}
        opacity={0.8}
      />
    );
  };

  if (loading) {
    return (
      <div className="scatter-container loading">
        <div className="loading-spinner"></div>
        <p>Loading correlation analysis...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="scatter-container error">
        <p className="error-message">Error loading scatter plot: {error}</p>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="scatter-container empty">
        <p className="empty-message">No data available for correlation analysis</p>
      </div>
    );
  }

  return (
    <div className="scatter-container">
      <div className="scatter-header">
        <h3>Mood vs Screen Time Correlation</h3>
        <p className="scatter-description">
          Analyze the relationship between your mood scores and daily screen time
        </p>
      </div>

      {/* Correlation Statistics */}
      <div className="correlation-stats">
        <div className="stat-item">
          <span className="stat-label">Correlation Coefficient:</span>
          <span className={`stat-value ${correlationDirection}`}>
            {correlation.toFixed(3)}
          </span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Strength:</span>
          <span className="stat-value">{getCorrelationInterpretation()}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Data Points:</span>
          <span className="stat-value">{data.length}</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={height}>
        <ScatterChart
          margin={{
            top: 20,
            right: 30,
            bottom: 40,
            left: 40,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            type="number"
            dataKey="x"
            name="Screen Time"
            unit=" min"
            stroke="#374151"
            fontSize={12}
            label={{ value: 'Screen Time (minutes)', position: 'insideBottom', offset: -10 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="Mood Score"
            domain={[1, 10]}
            stroke="#374151"
            fontSize={12}
            label={{ value: 'Mood Score', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip content={<CustomTooltip />} />
          
          {/* Reference lines for mood categories */}
          <ReferenceLine y={7} stroke="#22c55e" strokeDasharray="2 2" strokeOpacity={0.5} />
          <ReferenceLine y={4} stroke="#f59e0b" strokeDasharray="2 2" strokeOpacity={0.5} />

          <Scatter
            name="Mood vs Screen Time"
            data={scatterData}
            shape={<CustomDot />}
          />
        </ScatterChart>
      </ResponsiveContainer>

      {/* Interpretation */}
      <div className="correlation-interpretation">
        <h4>Interpretation</h4>
        <p>
          {correlation === 0 && "No linear relationship detected between mood and screen time."}
          {correlation > 0 && correlation < 0.3 && "There's a weak positive correlation - higher screen time tends to slightly increase mood scores."}
          {correlation > 0.3 && correlation < 0.7 && "There's a moderate positive correlation - higher screen time is associated with better mood."}
          {correlation >= 0.7 && "There's a strong positive correlation - screen time and mood are closely linked in a positive way."}
          {correlation < 0 && correlation > -0.3 && "There's a weak negative correlation - higher screen time tends to slightly decrease mood scores."}
          {correlation < -0.3 && correlation > -0.7 && "There's a moderate negative correlation - higher screen time is associated with lower mood."}
          {correlation <= -0.7 && "There's a strong negative correlation - increased screen time is closely linked to decreased mood."}
        </p>
        {data.length < 10 && (
          <p className="data-note">
            Note: More data points will improve the reliability of this correlation analysis.
          </p>
        )}
      </div>

      <style>{`
        .scatter-container {
          background: white;
          border-radius: 8px;
          padding: 1.5rem;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
          border: 1px solid #e2e8f0;
        }

        .scatter-header {
          margin-bottom: 1rem;
        }

        .scatter-header h3 {
          margin: 0 0 0.5rem 0;
          color: #1f2937;
          font-size: 1.25rem;
          font-weight: 600;
        }

        .scatter-description {
          margin: 0;
          color: #6b7280;
          font-size: 0.875rem;
        }

        .correlation-stats {
          display: flex;
          gap: 2rem;
          margin-bottom: 1.5rem;
          padding: 1rem;
          background: #f8fafc;
          border-radius: 6px;
          flex-wrap: wrap;
        }

        .stat-item {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .stat-label {
          font-size: 0.75rem;
          color: #6b7280;
          font-weight: 500;
        }

        .stat-value {
          font-size: 1rem;
          font-weight: 600;
          color: #1f2937;
        }

        .stat-value.positive {
          color: #059669;
        }

        .stat-value.negative {
          color: #dc2626;
        }

        .loading, .error, .empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: ${height}px;
          color: #6b7280;
        }

        .loading-spinner {
          width: 40px;
          height: 40px;
          border: 3px solid #e2e8f0;
          border-top: 3px solid #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .error-message {
          color: #ef4444;
          font-weight: 500;
        }

        .empty-message {
          font-style: italic;
        }

        .custom-tooltip {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 0.75rem;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }

        .tooltip-date {
          font-weight: 600;
          margin: 0 0 0.5rem 0;
          color: #1f2937;
        }

        .tooltip-mood, .tooltip-screentime {
          margin: 0.25rem 0;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.875rem;
        }

        .tooltip-indicator {
          width: 12px;
          height: 12px;
          border-radius: 50%;
        }

        .correlation-interpretation {
          margin-top: 1.5rem;
          padding: 1rem;
          background: #f8fafc;
          border-radius: 6px;
          border-left: 4px solid #3b82f6;
        }

        .correlation-interpretation h4 {
          margin: 0 0 0.5rem 0;
          color: #1f2937;
          font-size: 1rem;
          font-weight: 600;
        }

        .correlation-interpretation p {
          margin: 0.5rem 0;
          color: #4b5563;
          font-size: 0.875rem;
          line-height: 1.5;
        }

        .data-note {
          font-style: italic;
          color: #6b7280 !important;
        }

        @media (max-width: 640px) {
          .correlation-stats {
            gap: 1rem;
          }
          
          .stat-item {
            min-width: 120px;
          }
        }
      `}</style>
    </div>
  );
};

export default MoodScreenTimeScatterPlot;