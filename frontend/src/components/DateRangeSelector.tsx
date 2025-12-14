import React from 'react';
import { DateRange } from '../types';
import { getLastNDaysRange } from '../utils/chartUtils';

interface DateRangeSelectorProps {
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
  className?: string;
}

const DateRangeSelector: React.FC<DateRangeSelectorProps> = ({
  dateRange,
  onDateRangeChange,
  className = '',
}) => {
  const handlePresetChange = (preset: string) => {
    let range: DateRange;
    
    switch (preset) {
      case '7days':
        range = getLastNDaysRange(7);
        break;
      case '30days':
        range = getLastNDaysRange(30);
        break;
      case '90days':
        range = getLastNDaysRange(90);
        break;
      default:
        return;
    }
    
    onDateRangeChange(range);
  };

  const handleStartDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onDateRangeChange({
      ...dateRange,
      startDate: event.target.value,
    });
  };

  const handleEndDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onDateRangeChange({
      ...dateRange,
      endDate: event.target.value,
    });
  };

  return (
    <div className={`date-range-selector ${className}`}>
      <div className="preset-buttons">
        <button
          type="button"
          onClick={() => handlePresetChange('7days')}
          className="preset-btn"
        >
          Last 7 Days
        </button>
        <button
          type="button"
          onClick={() => handlePresetChange('30days')}
          className="preset-btn"
        >
          Last 30 Days
        </button>
        <button
          type="button"
          onClick={() => handlePresetChange('90days')}
          className="preset-btn"
        >
          Last 90 Days
        </button>
      </div>
      
      <div className="custom-range">
        <div className="date-input-group">
          <label htmlFor="start-date">From:</label>
          <input
            id="start-date"
            type="date"
            value={dateRange.startDate}
            onChange={handleStartDateChange}
            max={dateRange.endDate}
          />
        </div>
        
        <div className="date-input-group">
          <label htmlFor="end-date">To:</label>
          <input
            id="end-date"
            type="date"
            value={dateRange.endDate}
            onChange={handleEndDateChange}
            min={dateRange.startDate}
            max={new Date().toISOString().split('T')[0]}
          />
        </div>
      </div>

      <style>{`
        .date-range-selector {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          padding: 1rem;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .preset-buttons {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .preset-btn {
          padding: 0.5rem 1rem;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.875rem;
          transition: background-color 0.2s;
        }

        .preset-btn:hover {
          background: #2563eb;
        }

        .custom-range {
          display: flex;
          gap: 1rem;
          align-items: end;
          flex-wrap: wrap;
        }

        .date-input-group {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .date-input-group label {
          font-size: 0.875rem;
          font-weight: 500;
          color: #374151;
        }

        .date-input-group input {
          padding: 0.5rem;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          font-size: 0.875rem;
        }

        .date-input-group input:focus {
          outline: none;
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        @media (max-width: 640px) {
          .custom-range {
            flex-direction: column;
            align-items: stretch;
          }
          
          .preset-buttons {
            justify-content: center;
          }
        }
      `}</style>
    </div>
  );
};

export default DateRangeSelector;