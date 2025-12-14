import React, { useState, useEffect } from 'react';
import { ScreenTimeService } from '../services/api';
import { ScreenTimeEntry, PlatformUsage } from '../types';

interface ScreenTimeEntryListProps {
  onEntrySelect?: (entry: ScreenTimeEntry) => void;
  onEntryDeleted?: (entryId: number) => void;
  refreshTrigger?: number;
}

const ScreenTimeEntryList: React.FC<ScreenTimeEntryListProps> = ({
  onEntrySelect,
  onEntryDeleted,
  refreshTrigger
}) => {
  const [entries, setEntries] = useState<ScreenTimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadEntries = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await ScreenTimeService.getScreenTimeEntries({ limit: 30 });
      setEntries(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load screen time entries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEntries();
  }, [refreshTrigger]);

  const handleDelete = async (entryId: number) => {
    if (!window.confirm('Are you sure you want to delete this screen time entry?')) {
      return;
    }

    try {
      setDeletingId(entryId);
      await ScreenTimeService.deleteScreenTimeEntry(entryId);
      setEntries(prev => prev.filter(entry => entry.id !== entryId));
      onEntryDeleted?.(entryId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete entry');
    } finally {
      setDeletingId(null);
    }
  };

  const formatTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    if (hours === 0) {
      return `${mins}m`;
    } else if (mins === 0) {
      return `${hours}h`;
    } else {
      return `${hours}h ${mins}m`;
    }
  };

  const formatDate = (date: Date): string => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const renderPlatformBreakdown = (platforms: PlatformUsage[]): JSX.Element => {
    if (!platforms || platforms.length === 0) {
      return <span className="no-breakdown">No platform breakdown</span>;
    }

    return (
      <div className="platform-breakdown">
        {platforms.map((platform, index) => (
          <div key={index} className="platform-item">
            <span className="platform-name">{platform.platform}</span>
            <span className="platform-time">{formatTime(platform.minutes)}</span>
            <span className="platform-sessions">{platform.sessions} sessions</span>
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">Loading screen time entries...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <div className="error-message">{error}</div>
        <button onClick={loadEntries} className="retry-button">
          Try Again
        </button>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="empty-state">
        <h3>No Screen Time Entries</h3>
        <p>You haven't recorded any screen time data yet. Start by adding your first entry!</p>
      </div>
    );
  }

  return (
    <div className="screen-time-list">
      <h3>Screen Time History</h3>
      
      <div className="entries-container">
        {entries.map((entry) => (
          <div key={entry.id} className="entry-card">
            <div className="entry-header">
              <div className="entry-date">{formatDate(entry.date)}</div>
              <div className="entry-total">{formatTime(entry.totalMinutes)}</div>
            </div>
            
            <div className="entry-content">
              {renderPlatformBreakdown(entry.platformBreakdown)}
            </div>
            
            <div className="entry-actions">
              <button
                onClick={() => onEntrySelect?.(entry)}
                className="edit-button"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(entry.id)}
                disabled={deletingId === entry.id}
                className="delete-button"
              >
                {deletingId === entry.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        .screen-time-list {
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
        }

        .loading-container,
        .error-container,
        .empty-state {
          text-align: center;
          padding: 40px 20px;
        }

        .loading-spinner {
          font-size: 16px;
          color: #666;
        }

        .error-message {
          color: #dc3545;
          margin-bottom: 15px;
        }

        .retry-button {
          background-color: #007bff;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 4px;
          cursor: pointer;
        }

        .retry-button:hover {
          background-color: #0056b3;
        }

        .empty-state h3 {
          color: #666;
          margin-bottom: 10px;
        }

        .empty-state p {
          color: #888;
        }

        .entries-container {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }

        .entry-card {
          border: 1px solid #ddd;
          border-radius: 8px;
          padding: 20px;
          background-color: white;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }

        .entry-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
          padding-bottom: 10px;
          border-bottom: 1px solid #eee;
        }

        .entry-date {
          font-weight: bold;
          font-size: 16px;
          color: #333;
        }

        .entry-total {
          font-size: 18px;
          font-weight: bold;
          color: #007bff;
        }

        .entry-content {
          margin-bottom: 15px;
        }

        .no-breakdown {
          color: #888;
          font-style: italic;
        }

        .platform-breakdown {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .platform-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 12px;
          background-color: #f8f9fa;
          border-radius: 4px;
          border-left: 3px solid #007bff;
        }

        .platform-name {
          font-weight: 500;
          flex: 1;
        }

        .platform-time {
          color: #007bff;
          font-weight: bold;
          margin: 0 15px;
        }

        .platform-sessions {
          color: #666;
          font-size: 14px;
        }

        .entry-actions {
          display: flex;
          gap: 10px;
          justify-content: flex-end;
        }

        .edit-button,
        .delete-button {
          padding: 8px 16px;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;
        }

        .edit-button {
          background-color: #28a745;
          color: white;
        }

        .edit-button:hover {
          background-color: #218838;
        }

        .delete-button {
          background-color: #dc3545;
          color: white;
        }

        .delete-button:hover:not(:disabled) {
          background-color: #c82333;
        }

        .delete-button:disabled {
          background-color: #6c757d;
          cursor: not-allowed;
        }

        @media (max-width: 600px) {
          .entry-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 5px;
          }

          .platform-item {
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
          }

          .entry-actions {
            justify-content: stretch;
          }

          .edit-button,
          .delete-button {
            flex: 1;
          }
        }
      `}</style>
    </div>
  );
};

export default ScreenTimeEntryList;