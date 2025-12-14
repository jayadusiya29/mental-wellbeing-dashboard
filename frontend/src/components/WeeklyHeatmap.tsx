import React from 'react';
import { ChartDataPoint } from '../types';
import { 
  getMoodColor, 
  getDayOfWeek, 
  getDayName, 
  calculateHeatmapIntensity,
  formatScreenTime 
} from '../utils/chartUtils';

interface WeeklyHeatmapProps {
  data: ChartDataPoint[];
  loading?: boolean;
  error?: string;
  height?: number;
}

interface HeatmapCell {
  day: string;
  dayNumber: number;
  week: number;
  date: string;
  moodScore: number;
  screenTime: number;
  intensity: number;
}

const WeeklyHeatmap: React.FC<WeeklyHeatmapProps> = ({
  data,
  loading = false,
  error,
  height = 300,
}) => {
  // Process data into heatmap format
  const processHeatmapData = (): HeatmapCell[] => {
    if (!data || data.length === 0) return [];

    // Find max screen time for normalization
    const maxScreenTime = Math.max(...data.map(d => d.screenTime));
    
    // Sort data by date
    const sortedData = [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    // Group data by weeks
    const cells: HeatmapCell[] = [];
    let currentWeek = 0;
    let weekStartDate: Date | null = null;

    sortedData.forEach((point, index) => {
      const date = new Date(point.date);
      const dayNumber = getDayOfWeek(point.date);
      
      // Start new week on Sunday or if it's the first item
      if (dayNumber === 0 || weekStartDate === null) {
        if (index > 0 && dayNumber === 0) {
          currentWeek++;
        }
        weekStartDate = date;
      }

      cells.push({
        day: getDayName(dayNumber),
        dayNumber,
        week: currentWeek,
        date: point.date,
        moodScore: point.moodScore,
        screenTime: point.screenTime,
        intensity: calculateHeatmapIntensity(point.moodScore, point.screenTime, maxScreenTime),
      });
    });

    return cells;
  };

  const heatmapData = processHeatmapData();
  const weeks = [...new Set(heatmapData.map(cell => cell.week))];
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Get cell for specific week and day
  const getCell = (week: number, dayName: string): HeatmapCell | null => {
    return heatmapData.find(cell => cell.week === week && cell.day === dayName) || null;
  };

  // Get cell color based on mood and intensity
  const getCellColor = (cell: HeatmapCell | null): string => {
    if (!cell) return '#f8fafc'; // Empty cell color
    
    const baseColor = getMoodColor(cell.moodScore);
    const opacity = Math.max(0.3, cell.intensity); // Minimum 30% opacity
    
    // Convert hex to rgba
    const hex = baseColor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  if (loading) {
    return (
      <div className="heatmap-container loading">
        <div className="loading-spinner"></div>
        <p>Loading heatmap data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="heatmap-container error">
        <p className="error-message">Error loading heatmap: {error}</p>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="heatmap-container empty">
        <p className="empty-message">No data available for heatmap visualization</p>
      </div>
    );
  }

  return (
    <div className="heatmap-container">
      <div className="heatmap-header">
        <h3>Weekly Mood & Usage Heatmap</h3>
        <p className="heatmap-description">
          Visualize mood patterns and screen time intensity across days and weeks
        </p>
      </div>

      <div className="heatmap-wrapper">
        <div className="heatmap-grid">
          {/* Day labels */}
          <div className="day-labels">
            {days.map(day => (
              <div key={day} className="day-label">
                {day.slice(0, 3)}
              </div>
            ))}
          </div>

          {/* Week columns */}
          <div className="weeks-container">
            {weeks.map(week => (
              <div key={week} className="week-column">
                <div className="week-label">Week {week + 1}</div>
                <div className="week-cells">
                  {days.map(day => {
                    const cell = getCell(week, day);
                    return (
                      <div
                        key={`${week}-${day}`}
                        className="heatmap-cell"
                        style={{
                          backgroundColor: getCellColor(cell),
                        }}
                        title={
                          cell
                            ? `${day}, ${new Date(cell.date).toLocaleDateString()}\nMood: ${cell.moodScore}/10\nScreen Time: ${formatScreenTime(cell.screenTime)}`
                            : 'No data'
                        }
                      >
                        {cell && (
                          <div className="cell-content">
                            <div className="mood-score">{cell.moodScore}</div>
                            <div className="screen-time">{Math.round(cell.screenTime / 60)}h</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="heatmap-legend">
          <div className="legend-section">
            <h4>Mood Colors</h4>
            <div className="legend-items">
              <div className="legend-item">
                <div className="legend-color" style={{ backgroundColor: '#22c55e' }}></div>
                <span>Positive (7-10)</span>
              </div>
              <div className="legend-item">
                <div className="legend-color" style={{ backgroundColor: '#f59e0b' }}></div>
                <span>Neutral (4-6)</span>
              </div>
              <div className="legend-item">
                <div className="legend-color" style={{ backgroundColor: '#ef4444' }}></div>
                <span>Low (1-3)</span>
              </div>
            </div>
          </div>
          <div className="legend-section">
            <h4>Intensity</h4>
            <p className="legend-note">
              Opacity indicates combined mood and screen time intensity
            </p>
          </div>
        </div>
      </div>

      <style>{`
        .heatmap-container {
          background: white;
          border-radius: 8px;
          padding: 1.5rem;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
          border: 1px solid #e2e8f0;
        }

        .heatmap-header {
          margin-bottom: 1.5rem;
        }

        .heatmap-header h3 {
          margin: 0 0 0.5rem 0;
          color: #1f2937;
          font-size: 1.25rem;
          font-weight: 600;
        }

        .heatmap-description {
          margin: 0;
          color: #6b7280;
          font-size: 0.875rem;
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

        .heatmap-wrapper {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .heatmap-grid {
          display: flex;
          gap: 1rem;
          overflow-x: auto;
          padding-bottom: 0.5rem;
        }

        .day-labels {
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding-top: 2rem;
        }

        .day-label {
          height: 40px;
          display: flex;
          align-items: center;
          font-size: 0.75rem;
          font-weight: 500;
          color: #6b7280;
          min-width: 40px;
        }

        .weeks-container {
          display: flex;
          gap: 2px;
        }

        .week-column {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .week-label {
          height: 2rem;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
          font-weight: 500;
          color: #6b7280;
          min-width: 60px;
        }

        .week-cells {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .heatmap-cell {
          width: 60px;
          height: 40px;
          border-radius: 4px;
          border: 1px solid #e2e8f0;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .heatmap-cell:hover {
          transform: scale(1.05);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
          z-index: 10;
          position: relative;
        }

        .cell-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }

        .mood-score {
          font-size: 0.875rem;
          font-weight: 600;
          color: #1f2937;
        }

        .screen-time {
          font-size: 0.625rem;
          color: #6b7280;
        }

        .heatmap-legend {
          display: flex;
          gap: 2rem;
          flex-wrap: wrap;
        }

        .legend-section h4 {
          margin: 0 0 0.5rem 0;
          font-size: 0.875rem;
          font-weight: 600;
          color: #1f2937;
        }

        .legend-items {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.75rem;
          color: #6b7280;
        }

        .legend-color {
          width: 16px;
          height: 16px;
          border-radius: 2px;
          border: 1px solid #e2e8f0;
        }

        .legend-note {
          margin: 0;
          font-size: 0.75rem;
          color: #6b7280;
          max-width: 200px;
        }

        @media (max-width: 640px) {
          .heatmap-grid {
            gap: 0.5rem;
          }
          
          .day-label {
            min-width: 30px;
            font-size: 0.625rem;
          }
          
          .heatmap-cell {
            width: 45px;
            height: 30px;
          }
          
          .week-label {
            min-width: 45px;
            font-size: 0.625rem;
          }
          
          .mood-score {
            font-size: 0.75rem;
          }
          
          .screen-time {
            font-size: 0.5rem;
          }
        }
      `}</style>
    </div>
  );
};

export default WeeklyHeatmap;