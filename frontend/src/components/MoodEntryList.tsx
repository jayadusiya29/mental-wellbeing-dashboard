import React, { useState, useEffect } from 'react';
import { MoodService } from '../services/api';
import { MoodEntry } from '../types';

interface MoodEntryListProps {
  onEditEntry?: (entry: MoodEntry) => void;
  refreshTrigger?: number; // Used to trigger refresh from parent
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

export const MoodEntryList: React.FC<MoodEntryListProps> = ({
  onEditEntry,
  refreshTrigger
}) => {
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days ago
    endDate: new Date().toISOString().split('T')[0] // today
  });

  const loadEntries = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await MoodService.getMoodEntries({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
      });
      
      setEntries(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load mood entries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEntries();
  }, [dateRange.startDate, dateRange.endDate, refreshTrigger]);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this mood entry?')) {
      return;
    }

    try {
      await MoodService.deleteMoodEntry(id);
      setEntries(prev => prev.filter(entry => entry.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete mood entry');
    }
  };

  const getMoodColor = (score: number) => {
    if (score <= 3) return '#ef4444'; // red
    if (score <= 5) return '#f97316'; // orange
    if (score <= 7) return '#eab308'; // yellow
    return '#22c55e'; // green
  };

  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <div>Loading mood entries...</div>
      </div>
    );
  }

  return (
    <div className="mood-entry-list">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2>Your Mood History</h2>
        
        {/* Date Range Filter */}
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <label style={{ fontSize: '0.875rem', color: '#6b7280' }}>From:</label>
          <input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
            max={dateRange.endDate}
            style={{
              padding: '0.25rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.25rem',
              fontSize: '0.875rem'
            }}
          />
          
          <label style={{ fontSize: '0.875rem', color: '#6b7280' }}>To:</label>
          <input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
            min={dateRange.startDate}
            max={new Date().toISOString().split('T')[0]}
            style={{
              padding: '0.25rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.25rem',
              fontSize: '0.875rem'
            }}
          />
        </div>
      </div>

      {error && (
        <div style={{ color: '#ef4444', marginBottom: '1rem', padding: '0.75rem', backgroundColor: '#fef2f2', borderRadius: '0.375rem' }}>
          {error}
        </div>
      )}

      {entries.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
          <p>No mood entries found for the selected date range.</p>
          <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
            Start tracking your mood to see your history here!
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {entries.map(entry => (
            <div
              key={entry.id}
              style={{
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                padding: '1rem',
                backgroundColor: 'white',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 'bold' }}>
                    {formatDate(entry.date)}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                    <div
                      style={{
                        width: '1rem',
                        height: '1rem',
                        borderRadius: '50%',
                        backgroundColor: getMoodColor(entry.moodScore)
                      }}
                    />
                    <span style={{ fontWeight: 'bold', color: getMoodColor(entry.moodScore) }}>
                      {entry.moodScore}/10 - {MOOD_LABELS[entry.moodScore as keyof typeof MOOD_LABELS]}
                    </span>
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {onEditEntry && (
                    <button
                      onClick={() => onEditEntry(entry)}
                      style={{
                        padding: '0.25rem 0.75rem',
                        backgroundColor: '#3b82f6',
                        color: 'white',
                        border: 'none',
                        borderRadius: '0.25rem',
                        cursor: 'pointer',
                        fontSize: '0.875rem'
                      }}
                    >
                      Edit
                    </button>
                  )}
                  
                  <button
                    onClick={() => handleDelete(entry.id)}
                    style={{
                      padding: '0.25rem 0.75rem',
                      backgroundColor: '#ef4444',
                      color: 'white',
                      border: 'none',
                      borderRadius: '0.25rem',
                      cursor: 'pointer',
                      fontSize: '0.875rem'
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Contributing Factors */}
              {entry.factors && entry.factors.length > 0 && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0 0 0.25rem 0' }}>
                    Contributing factors:
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                    {entry.factors.map((factor, index) => (
                      <span
                        key={index}
                        style={{
                          padding: '0.125rem 0.5rem',
                          backgroundColor: '#f3f4f6',
                          borderRadius: '0.25rem',
                          fontSize: '0.75rem',
                          color: '#374151'
                        }}
                      >
                        {factor}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {entry.notes && (
                <div>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0 0 0.25rem 0' }}>
                    Notes:
                  </p>
                  <p style={{ fontSize: '0.875rem', color: '#374151', margin: 0, lineHeight: '1.4' }}>
                    {entry.notes}
                  </p>
                </div>
              )}

              {/* Timestamp */}
              <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.75rem', textAlign: 'right' }}>
                Added {new Date(entry.createdAt).toLocaleString()}
                {entry.updatedAt && new Date(entry.updatedAt) > new Date(entry.createdAt) && (
                  <span> • Updated {new Date(entry.updatedAt).toLocaleString()}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};