import React, { useState, useEffect } from 'react';
import { ScreenTimeService } from '../services/api';
import { CreateScreenTimeRequest, PlatformUsage, ScreenTimeEntry } from '../types';

interface ScreenTimeEntryFormProps {
  onEntryCreated?: (entry: ScreenTimeEntry) => void;
  onEntryUpdated?: (entry: ScreenTimeEntry) => void;
  existingEntry?: ScreenTimeEntry;
  selectedDate?: string;
}

interface TimeInput {
  hours: number;
  minutes: number;
}

const ScreenTimeEntryForm: React.FC<ScreenTimeEntryFormProps> = ({
  onEntryCreated,
  onEntryUpdated,
  existingEntry,
  selectedDate
}) => {
  const [timeInput, setTimeInput] = useState<TimeInput>({ hours: 0, minutes: 0 });
  const [platforms, setPlatforms] = useState<PlatformUsage[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [date, setDate] = useState<string>('');

  // Initialize form with existing entry data or defaults
  useEffect(() => {
    if (existingEntry) {
      const totalHours = Math.floor(existingEntry.totalMinutes / 60);
      const remainingMinutes = existingEntry.totalMinutes % 60;
      
      setTimeInput({ hours: totalHours, minutes: remainingMinutes });
      setPlatforms(existingEntry.platformBreakdown || []);
      setDate(new Date(existingEntry.date).toISOString().split('T')[0]);
    } else {
      // Set default date to today or selected date
      const defaultDate = selectedDate || new Date().toISOString().split('T')[0];
      setDate(defaultDate);
    }
  }, [existingEntry, selectedDate]);

  const totalMinutes = timeInput.hours * 60 + timeInput.minutes;

  const handleTimeChange = (field: keyof TimeInput, value: string) => {
    const numValue = parseInt(value) || 0;
    
    if (field === 'hours' && (numValue < 0 || numValue > 24)) {
      setError('Hours must be between 0 and 24');
      return;
    }
    
    if (field === 'minutes' && (numValue < 0 || numValue > 59)) {
      setError('Minutes must be between 0 and 59');
      return;
    }

    setError('');
    setTimeInput(prev => ({ ...prev, [field]: numValue }));
  };

  const addPlatform = () => {
    setPlatforms(prev => [...prev, { platform: '', minutes: 0, sessions: 1 }]);
  };

  const removePlatform = (index: number) => {
    setPlatforms(prev => prev.filter((_, i) => i !== index));
  };

  const updatePlatform = (index: number, field: keyof PlatformUsage, value: string | number) => {
    setPlatforms(prev => prev.map((platform, i) => 
      i === index ? { ...platform, [field]: value } : platform
    ));
  };

  const validateForm = (): boolean => {
    setError('');

    // Validate total time
    if (totalMinutes < 0 || totalMinutes > 1440) {
      setError('Total screen time must be between 0 and 24 hours (1440 minutes)');
      return false;
    }

    // Validate date
    if (!date) {
      setError('Date is required');
      return false;
    }

    const selectedDateObj = new Date(date);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    if (selectedDateObj > today) {
      setError('Date cannot be in the future');
      return false;
    }

    // Validate platforms if provided
    if (platforms.length > 0) {
      let totalPlatformMinutes = 0;
      
      for (let i = 0; i < platforms.length; i++) {
        const platform = platforms[i];
        
        if (!platform.platform.trim()) {
          setError(`Platform name is required for entry ${i + 1}`);
          return false;
        }
        
        if (platform.minutes < 0) {
          setError(`Platform minutes cannot be negative for ${platform.platform}`);
          return false;
        }
        
        if (platform.sessions < 0) {
          setError(`Platform sessions cannot be negative for ${platform.platform}`);
          return false;
        }
        
        totalPlatformMinutes += platform.minutes;
      }

      // Allow some tolerance for rounding differences
      if (Math.abs(totalPlatformMinutes - totalMinutes) > 5) {
        setError('Platform breakdown total does not match total screen time');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const entryData: CreateScreenTimeRequest = {
        date,
        totalMinutes,
        platformBreakdown: platforms.length > 0 ? platforms : undefined
      };

      if (existingEntry) {
        // Update existing entry
        const updatedEntry = await ScreenTimeService.updateScreenTimeEntry(
          existingEntry.id, 
          {
            totalMinutes,
            platformBreakdown: platforms.length > 0 ? platforms : undefined
          }
        );
        onEntryUpdated?.(updatedEntry);
      } else {
        // Create new entry
        const newEntry = await ScreenTimeService.createScreenTimeEntry(entryData);
        onEntryCreated?.(newEntry);
        
        // Reset form after successful creation
        setTimeInput({ hours: 0, minutes: 0 });
        setPlatforms([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save screen time entry');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="screen-time-form">
      <h3>{existingEntry ? 'Update Screen Time Entry' : 'Add Screen Time Entry'}</h3>
      
      <form onSubmit={handleSubmit}>
        {/* Date Input */}
        <div className="form-group">
          <label htmlFor="date">Date:</label>
          <input
            type="date"
            id="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={!!existingEntry} // Don't allow date changes for existing entries
            required
          />
        </div>

        {/* Time Input */}
        <div className="form-group">
          <label>Total Screen Time:</label>
          <div className="time-input">
            <div className="time-field">
              <input
                type="number"
                min="0"
                max="24"
                value={timeInput.hours}
                onChange={(e) => handleTimeChange('hours', e.target.value)}
                placeholder="0"
              />
              <span>hours</span>
            </div>
            <div className="time-field">
              <input
                type="number"
                min="0"
                max="59"
                value={timeInput.minutes}
                onChange={(e) => handleTimeChange('minutes', e.target.value)}
                placeholder="0"
              />
              <span>minutes</span>
            </div>
          </div>
          <div className="total-display">
            Total: {totalMinutes} minutes ({Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m)
          </div>
        </div>

        {/* Platform Breakdown */}
        <div className="form-group">
          <label>Platform Breakdown (Optional):</label>
          <div className="platforms-section">
            {platforms.map((platform, index) => (
              <div key={index} className="platform-entry">
                <input
                  type="text"
                  placeholder="Platform name (e.g., Instagram, TikTok)"
                  value={platform.platform}
                  onChange={(e) => updatePlatform(index, 'platform', e.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Minutes"
                  value={platform.minutes}
                  onChange={(e) => updatePlatform(index, 'minutes', parseInt(e.target.value) || 0)}
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Sessions"
                  value={platform.sessions}
                  onChange={(e) => updatePlatform(index, 'sessions', parseInt(e.target.value) || 0)}
                />
                <button
                  type="button"
                  onClick={() => removePlatform(index)}
                  className="remove-platform"
                >
                  Remove
                </button>
              </div>
            ))}
            
            <button
              type="button"
              onClick={addPlatform}
              className="add-platform"
            >
              Add Platform
            </button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting || totalMinutes > 1440}
          className="submit-button"
        >
          {isSubmitting 
            ? 'Saving...' 
            : existingEntry 
              ? 'Update Entry' 
              : 'Add Entry'
          }
        </button>
      </form>

      <style>{`
        .screen-time-form {
          max-width: 600px;
          margin: 0 auto;
          padding: var(--spacing-2xl);
          border: 1px solid var(--card-border);
          border-radius: 8px;
          background-color: var(--card-bg);
          width: 100%;
        }

        .screen-time-form h3 {
          color: var(--text-primary);
          font-size: var(--font-size-xl);
          margin-bottom: var(--spacing-lg);
          text-align: center;
        }

        .form-group {
          margin-bottom: var(--spacing-xl);
        }

        .form-group label {
          display: block;
          margin-bottom: var(--spacing-sm);
          font-weight: bold;
          color: var(--text-primary);
          font-size: var(--font-size-base);
        }

        .form-group input {
          width: 100%;
          padding: var(--spacing-md);
          border: 1px solid var(--input-border);
          border-radius: 4px;
          font-size: var(--font-size-base);
          background-color: var(--input-bg);
          color: var(--text-primary);
          min-height: 44px;
        }

        .form-group input:focus {
          outline: none;
          border-color: var(--input-focus-border);
          box-shadow: var(--focus-ring);
        }

        .time-input {
          display: flex;
          gap: var(--spacing-lg);
          align-items: center;
          flex-wrap: wrap;
        }

        .time-field {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
          flex: 1;
          min-width: 120px;
        }

        .time-field input {
          width: 80px;
          flex: none;
        }

        .time-field span {
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
          white-space: nowrap;
        }

        .total-display {
          margin-top: var(--spacing-sm);
          font-size: var(--font-size-sm);
          color: var(--text-secondary);
          font-weight: 500;
        }

        .platforms-section {
          border: 1px solid var(--border-primary);
          padding: var(--spacing-lg);
          border-radius: 4px;
          background-color: var(--bg-tertiary);
        }

        .platform-entry {
          display: flex;
          gap: var(--spacing-md);
          margin-bottom: var(--spacing-md);
          align-items: center;
          flex-wrap: wrap;
        }

        .platform-entry input {
          flex: 1;
          min-width: 120px;
        }

        .platform-entry input:first-child {
          flex: 2;
          min-width: 150px;
        }

        .remove-platform {
          background-color: var(--border-error);
          color: var(--text-inverse);
          border: none;
          padding: var(--spacing-sm) var(--spacing-md);
          border-radius: 4px;
          cursor: pointer;
          font-size: var(--font-size-sm);
          min-height: 44px;
          white-space: nowrap;
          transition: background-color 0.2s ease;
        }

        .remove-platform:hover {
          opacity: 0.9;
        }

        .add-platform {
          background-color: var(--border-success);
          color: var(--text-inverse);
          border: none;
          padding: var(--spacing-sm) var(--spacing-lg);
          border-radius: 4px;
          cursor: pointer;
          font-size: var(--font-size-base);
          min-height: 44px;
          transition: background-color 0.2s ease;
        }

        .add-platform:hover {
          opacity: 0.9;
        }

        .error-message {
          background-color: var(--bg-tertiary);
          color: var(--border-error);
          padding: var(--spacing-md);
          border-radius: 4px;
          margin-bottom: var(--spacing-lg);
          border: 1px solid var(--border-error);
          font-size: var(--font-size-sm);
        }

        .submit-button {
          background-color: var(--color-primary);
          color: var(--text-inverse);
          border: none;
          padding: var(--spacing-md) var(--spacing-xl);
          border-radius: 4px;
          cursor: pointer;
          font-size: var(--font-size-base);
          width: 100%;
          min-height: 48px;
          font-weight: 500;
          transition: background-color 0.2s ease;
        }

        .submit-button:hover:not(:disabled) {
          background-color: var(--color-primary-hover);
        }

        .submit-button:disabled {
          background-color: var(--text-disabled);
          cursor: not-allowed;
        }

        /* Mobile responsive design */
        @media (max-width: 767px) {
          .screen-time-form {
            padding: var(--spacing-lg);
            margin: var(--spacing-md);
            border-radius: 6px;
          }
          
          .screen-time-form h3 {
            font-size: var(--font-size-lg);
            margin-bottom: var(--spacing-md);
          }
          
          .form-group {
            margin-bottom: var(--spacing-lg);
          }
          
          .form-group label {
            font-size: var(--font-size-sm);
            margin-bottom: var(--spacing-xs);
          }
          
          .form-group input {
            font-size: 16px; /* Prevents zoom on iOS */
            padding: var(--spacing-md);
            min-height: 48px;
          }
          
          .time-input {
            flex-direction: column;
            align-items: stretch;
            gap: var(--spacing-md);
          }
          
          .time-field {
            justify-content: space-between;
            min-width: auto;
          }
          
          .time-field input {
            width: 100px;
          }
          
          .platform-entry {
            flex-direction: column;
            align-items: stretch;
            gap: var(--spacing-sm);
          }
          
          .platform-entry input {
            min-width: auto;
            width: 100%;
          }
          
          .remove-platform {
            align-self: flex-end;
            width: auto;
            min-width: 100px;
          }
          
          .platforms-section {
            padding: var(--spacing-md);
          }
        }
        
        @media (max-width: 480px) {
          .screen-time-form {
            padding: var(--spacing-md);
            margin: var(--spacing-sm);
          }
          
          .screen-time-form h3 {
            font-size: var(--font-size-base);
          }
          
          .time-field {
            flex-direction: column;
            align-items: center;
            text-align: center;
          }
          
          .time-field input {
            width: 80px;
            margin-bottom: var(--spacing-xs);
          }
          
          .platform-entry {
            gap: var(--spacing-xs);
          }
          
          .remove-platform {
            width: 100%;
            margin-top: var(--spacing-xs);
          }
        }
        
        /* Touch-friendly enhancements */
        @media (hover: none) and (pointer: coarse) {
          .form-group input {
            min-height: 48px;
            font-size: 16px;
          }
          
          .remove-platform,
          .add-platform,
          .submit-button {
            min-height: 48px;
            padding: var(--spacing-md) var(--spacing-lg);
          }
          
          .remove-platform:active,
          .add-platform:active,
          .submit-button:active {
            transform: scale(0.98);
            transition: transform 0.1s ease;
          }
        }
        
        /* Landscape orientation for mobile */
        @media (max-width: 767px) and (orientation: landscape) {
          .screen-time-form {
            max-height: 90vh;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
          }
          
          .form-group {
            margin-bottom: var(--spacing-md);
          }
          
          .time-input {
            flex-direction: row;
            gap: var(--spacing-lg);
          }
          
          .time-field {
            flex-direction: row;
          }
        }
      `}</style>
    </div>
  );
};

export default ScreenTimeEntryForm;