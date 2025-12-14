import React, { useState, useEffect } from 'react';
import { MoodService } from '../services/api';
import { CreateMoodEntryRequest, UpdateMoodEntryRequest, MoodEntry } from '../types';

interface MoodEntryFormProps {
  selectedDate?: string;
  existingEntry?: MoodEntry;
  onSuccess?: (entry: MoodEntry) => void;
  onCancel?: () => void;
}

const MOOD_LABELS = {
  1: 'Terrible',
  2: 'Very Bad',
  3: 'Bad',
  4: 'Poor',
  5: 'Okay',
  6: 'Fair',
  7: 'Good',
  8: 'Very Good',
  9: 'Great',
  10: 'Excellent'
};

const COMMON_FACTORS = [
  'Work stress',
  'Sleep quality',
  'Exercise',
  'Social interaction',
  'Weather',
  'Health',
  'Family',
  'Finances',
  'Relationships',
  'Screen time'
];

export const MoodEntryForm: React.FC<MoodEntryFormProps> = ({
  selectedDate,
  existingEntry,
  onSuccess,
  onCancel
}) => {
  const [formData, setFormData] = useState({
    date: selectedDate || new Date().toISOString().split('T')[0],
    moodScore: existingEntry?.moodScore || 5,
    notes: existingEntry?.notes || '',
    factors: existingEntry?.factors || []
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customFactor, setCustomFactor] = useState('');

  const isEditing = !!existingEntry;

  useEffect(() => {
    if (selectedDate) {
      setFormData(prev => ({ ...prev, date: selectedDate }));
    }
  }, [selectedDate]);

  const handleMoodScoreChange = (score: number) => {
    setFormData(prev => ({ ...prev, moodScore: score }));
  };

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, notes: e.target.value }));
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, date: e.target.value }));
  };

  const toggleFactor = (factor: string) => {
    setFormData(prev => ({
      ...prev,
      factors: prev.factors.includes(factor)
        ? prev.factors.filter(f => f !== factor)
        : [...prev.factors, factor]
    }));
  };

  const addCustomFactor = () => {
    if (customFactor.trim() && !formData.factors.includes(customFactor.trim())) {
      setFormData(prev => ({
        ...prev,
        factors: [...prev.factors, customFactor.trim()]
      }));
      setCustomFactor('');
    }
  };

  const removeFactor = (factor: string) => {
    setFormData(prev => ({
      ...prev,
      factors: prev.factors.filter(f => f !== factor)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      let result: MoodEntry;

      if (isEditing) {
        const updateData: UpdateMoodEntryRequest = {
          moodScore: formData.moodScore,
          notes: formData.notes || undefined,
          factors: formData.factors.length > 0 ? formData.factors : undefined
        };
        result = await MoodService.updateMoodEntry(existingEntry.id, updateData);
      } else {
        const createData: CreateMoodEntryRequest = {
          date: formData.date,
          moodScore: formData.moodScore,
          notes: formData.notes || undefined,
          factors: formData.factors.length > 0 ? formData.factors : undefined
        };
        result = await MoodService.createMoodEntry(createData);
      }

      onSuccess?.(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getMoodColor = (score: number) => {
    // Use CSS custom properties for theme-aware colors
    if (score <= 3) return 'var(--mood-bad)';
    if (score <= 5) return 'var(--mood-poor)';
    if (score <= 7) return 'var(--mood-neutral)';
    return 'var(--mood-good)';
  };

  return (
    <div className="mood-entry-form" style={{
      backgroundColor: 'var(--card-bg)',
      border: '1px solid var(--card-border)',
      borderRadius: '12px',
      padding: 'var(--spacing-2xl)',
      boxShadow: 'var(--shadow-md)',
      maxWidth: '600px',
      margin: '0 auto',
      width: '100%'
    }}>
      <h2 style={{ color: 'var(--text-primary)' }}>
        {isEditing ? 'Update Mood Entry' : 'Add Mood Entry'}
      </h2>
      
      {error && (
        <div className="error-message" style={{ 
          color: 'var(--border-error)', 
          marginBottom: '1rem',
          padding: '0.75rem',
          backgroundColor: 'var(--bg-tertiary)',
          border: '1px solid var(--border-error)',
          borderRadius: '6px'
        }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Date Selection */}
        <div className="form-group" style={{ marginBottom: '1.5rem' }}>
          <label htmlFor="date" style={{ 
            display: 'block', 
            marginBottom: '0.5rem', 
            fontWeight: 'bold',
            color: 'var(--text-primary)'
          }}>
            Date
          </label>
          <input
            type="date"
            id="date"
            value={formData.date}
            onChange={handleDateChange}
            disabled={isEditing} // Don't allow changing date when editing
            max={new Date().toISOString().split('T')[0]} // Don't allow future dates
            style={{
              padding: '0.5rem',
              border: '1px solid var(--input-border)',
              borderRadius: '0.375rem',
              fontSize: '1rem',
              backgroundColor: 'var(--input-bg)',
              color: 'var(--text-primary)',
              minHeight: '44px'
            }}
            required
          />
        </div>

        {/* Mood Score Selection */}
        <div className="form-group" style={{ marginBottom: '1.5rem' }}>
          <label style={{ 
            display: 'block', 
            marginBottom: '0.5rem', 
            fontWeight: 'bold',
            color: 'var(--text-primary)'
          }}>
            Mood Score: {formData.moodScore} - {MOOD_LABELS[formData.moodScore as keyof typeof MOOD_LABELS]}
          </label>
          
          <div style={{ marginBottom: '1rem' }}>
            <input
              type="range"
              min="1"
              max="10"
              value={formData.moodScore}
              onChange={(e) => handleMoodScoreChange(parseInt(e.target.value))}
              style={{
                width: '100%',
                height: '8px',
                background: `linear-gradient(to right, #ef4444 0%, #f97316 30%, #eab308 60%, #22c55e 100%)`,
                borderRadius: '4px',
                outline: 'none'
              }}
            />
          </div>

          {/* Mood Scale Visual */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            fontSize: '0.875rem', 
            color: 'var(--text-tertiary)' 
          }}>
            <span>1 - Terrible</span>
            <span>5 - Okay</span>
            <span>10 - Excellent</span>
          </div>
        </div>

        {/* Contributing Factors */}
        <div className="form-group" style={{ marginBottom: '1.5rem' }}>
          <label style={{ 
            display: 'block', 
            marginBottom: '0.5rem', 
            fontWeight: 'bold',
            color: 'var(--text-primary)'
          }}>
            Contributing Factors (Optional)
          </label>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem', marginBottom: '1rem' }}>
            {COMMON_FACTORS.map(factor => (
              <button
                key={factor}
                type="button"
                onClick={() => toggleFactor(factor)}
                style={{
                  padding: '0.5rem',
                  border: '1px solid var(--border-primary)',
                  borderRadius: '0.375rem',
                  backgroundColor: formData.factors.includes(factor) ? 'var(--color-primary)' : 'var(--button-secondary-bg)',
                  color: formData.factors.includes(factor) ? 'var(--text-inverse)' : 'var(--button-secondary-text)',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  minHeight: '44px',
                  transition: 'all 0.2s ease'
                }}
              >
                {factor}
              </button>
            ))}
          </div>

          {/* Custom Factor Input */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              placeholder="Add custom factor..."
              value={customFactor}
              onChange={(e) => setCustomFactor(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomFactor())}
              style={{
                flex: 1,
                padding: '0.5rem',
                border: '1px solid var(--input-border)',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                backgroundColor: 'var(--input-bg)',
                color: 'var(--text-primary)',
                minHeight: '44px'
              }}
            />
            <button
              type="button"
              onClick={addCustomFactor}
              disabled={!customFactor.trim()}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--text-inverse)',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: customFactor.trim() ? 'pointer' : 'not-allowed',
                opacity: customFactor.trim() ? 1 : 0.5,
                minHeight: '44px'
              }}
            >
              Add
            </button>
          </div>

          {/* Selected Factors */}
          {formData.factors.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <p style={{ 
                fontSize: '0.875rem', 
                color: 'var(--text-secondary)', 
                marginBottom: '0.5rem' 
              }}>
                Selected factors:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {formData.factors.map(factor => (
                  <span
                    key={factor}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.25rem 0.5rem',
                      backgroundColor: 'var(--bg-tertiary)',
                      borderRadius: '0.375rem',
                      fontSize: '0.875rem',
                      color: 'var(--text-primary)'
                    }}
                  >
                    {factor}
                    <button
                      type="button"
                      onClick={() => removeFactor(factor)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-tertiary)',
                        cursor: 'pointer',
                        padding: '0',
                        marginLeft: '0.25rem',
                        minHeight: 'auto'
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="form-group" style={{ marginBottom: '1.5rem' }}>
          <label htmlFor="notes" style={{ 
            display: 'block', 
            marginBottom: '0.5rem', 
            fontWeight: 'bold',
            color: 'var(--text-primary)'
          }}>
            Notes (Optional)
          </label>
          <textarea
            id="notes"
            value={formData.notes}
            onChange={handleNotesChange}
            placeholder="How are you feeling today? What's on your mind?"
            maxLength={1000}
            rows={4}
            style={{
              width: '100%',
              padding: '0.5rem',
              border: '1px solid var(--input-border)',
              borderRadius: '0.375rem',
              fontSize: '1rem',
              resize: 'vertical',
              backgroundColor: 'var(--input-bg)',
              color: 'var(--text-primary)'
            }}
          />
          <div style={{ 
            fontSize: '0.75rem', 
            color: 'var(--text-tertiary)', 
            textAlign: 'right', 
            marginTop: '0.25rem' 
          }}>
            {formData.notes.length}/1000 characters
          </div>
        </div>

        {/* Submit Buttons */}
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              style={{
                padding: '0.75rem 1.5rem',
                border: '1px solid var(--border-primary)',
                borderRadius: '0.375rem',
                backgroundColor: 'var(--button-secondary-bg)',
                color: 'var(--button-secondary-text)',
                cursor: 'pointer',
                fontSize: '1rem',
                minHeight: '44px'
              }}
            >
              Cancel
            </button>
          )}
          
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: getMoodColor(formData.moodScore),
              color: 'white',
              border: 'none',
              borderRadius: '0.375rem',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              fontSize: '1rem',
              opacity: isSubmitting ? 0.7 : 1
            }}
          >
            {isSubmitting ? 'Saving...' : (isEditing ? 'Update Entry' : 'Save Entry')}
          </button>
        </div>
      </form>
    </div>
  );
};

      {/* Responsive styles */}
      <style>{`
        /* Mobile responsive design for MoodEntryForm */
        @media (max-width: 767px) {
          .mood-entry-form {
            padding: var(--spacing-lg) !important;
            margin: var(--spacing-md) !important;
            border-radius: 8px !important;
          }
          
          .mood-entry-form h2 {
            font-size: var(--font-size-lg) !important;
            text-align: center;
            margin-bottom: var(--spacing-lg) !important;
          }
          
          .form-group {
            margin-bottom: var(--spacing-lg) !important;
          }
          
          .form-group label {
            font-size: var(--font-size-sm) !important;
            margin-bottom: var(--spacing-sm) !important;
          }
          
          .form-group input[type="date"],
          .form-group input[type="range"],
          .form-group textarea {
            font-size: 16px !important; /* Prevents zoom on iOS */
            padding: var(--spacing-md) !important;
            min-height: 48px !important;
          }
          
          .form-group textarea {
            min-height: 120px !important;
          }
          
          /* Factor buttons responsive grid */
          .form-group > div[style*="grid-template-columns"] {
            grid-template-columns: 1fr 1fr !important;
            gap: var(--spacing-sm) !important;
          }
          
          .form-group button[type="button"] {
            padding: var(--spacing-md) var(--spacing-sm) !important;
            font-size: var(--font-size-xs) !important;
            min-height: 48px !important;
            text-align: center;
            word-wrap: break-word;
          }
          
          /* Custom factor input */
          .form-group > div[style*="display: flex"] {
            flex-direction: column !important;
            gap: var(--spacing-sm) !important;
          }
          
          .form-group > div[style*="display: flex"] input {
            margin-bottom: 0 !important;
          }
          
          .form-group > div[style*="display: flex"] button {
            width: 100% !important;
          }
          
          /* Selected factors */
          .form-group > div[style*="flex-wrap: wrap"] {
            gap: var(--spacing-xs) !important;
          }
          
          .form-group > div[style*="flex-wrap: wrap"] span {
            font-size: var(--font-size-xs) !important;
            padding: var(--spacing-xs) var(--spacing-sm) !important;
          }
          
          /* Submit buttons */
          .mood-entry-form > form > div:last-child {
            flex-direction: column !important;
            gap: var(--spacing-sm) !important;
          }
          
          .mood-entry-form > form > div:last-child button {
            width: 100% !important;
            padding: var(--spacing-md) var(--spacing-lg) !important;
            font-size: var(--font-size-base) !important;
            min-height: 48px !important;
          }
        }
        
        @media (max-width: 480px) {
          .mood-entry-form {
            padding: var(--spacing-md) !important;
            margin: var(--spacing-sm) !important;
          }
          
          .mood-entry-form h2 {
            font-size: var(--font-size-base) !important;
          }
          
          /* Single column layout for factor buttons on very small screens */
          .form-group > div[style*="grid-template-columns"] {
            grid-template-columns: 1fr !important;
          }
          
          .form-group button[type="button"] {
            font-size: var(--font-size-sm) !important;
            padding: var(--spacing-md) !important;
          }
        }
        
        /* Touch-friendly enhancements */
        @media (hover: none) and (pointer: coarse) {
          .form-group input[type="range"] {
            height: 48px !important;
            -webkit-appearance: none;
            appearance: none;
          }
          
          .form-group input[type="range"]::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background: var(--color-primary);
            cursor: pointer;
            border: 2px solid var(--bg-primary);
            box-shadow: var(--shadow-sm);
          }
          
          .form-group input[type="range"]::-moz-range-thumb {
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background: var(--color-primary);
            cursor: pointer;
            border: 2px solid var(--bg-primary);
            box-shadow: var(--shadow-sm);
          }
          
          .form-group button[type="button"]:active {
            transform: scale(0.98);
            transition: transform 0.1s ease;
          }
        }
        
        /* Landscape orientation adjustments */
        @media (max-width: 767px) and (orientation: landscape) {
          .mood-entry-form {
            max-height: 90vh;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
          }
          
          .form-group {
            margin-bottom: var(--spacing-md) !important;
          }
          
          .form-group textarea {
            min-height: 80px !important;
          }
        }
      `}</style>