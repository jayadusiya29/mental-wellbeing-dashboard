import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

interface BackupMetadata {
  version: string;
  timestamp: string;
  userId: number;
  dataTypes: string[];
  checksum: string;
}

interface BackupListItem {
  backupId: string;
  metadata: BackupMetadata;
}

export const BackupManager: React.FC = () => {
  const [backups, setBackups] = useState<BackupListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.get('/backup');
      if (response.data.success) {
        // Transform the metadata into the expected format
        const backupList = response.data.backups.map((metadata: BackupMetadata) => ({
          backupId: `backup_${metadata.userId}_${new Date(metadata.timestamp).getTime()}`,
          metadata
        }));
        setBackups(backupList);
      } else {
        setError('Failed to load backups');
      }
    } catch (err) {
      setError('Error loading backups: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const createBackup = async () => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      
      const response = await api.post('/backup');
      if (response.data.success) {
        setSuccess('Backup created successfully');
        await loadBackups(); // Reload the backup list
      } else {
        setError('Failed to create backup: ' + response.data.error);
      }
    } catch (err) {
      setError('Error creating backup: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const restoreBackup = async (backupId: string) => {
    if (!window.confirm('Are you sure you want to restore this backup? This will overwrite existing data.')) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      
      const response = await api.post(`/backup/${backupId}/restore`);
      if (response.data.success) {
        const { restoredRecords } = response.data;
        setSuccess(
          `Backup restored successfully! ` +
          `Restored: ${restoredRecords.moodEntries} mood entries, ` +
          `${restoredRecords.screenTimeEntries} screen time entries, ` +
          `${restoredRecords.insights} insights, ` +
          `${restoredRecords.recommendations} recommendations.`
        );
      } else {
        setError('Failed to restore backup: ' + response.data.error);
      }
    } catch (err) {
      setError('Error restoring backup: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const formatDataTypes = (dataTypes: string[]) => {
    return dataTypes.join(', ');
  };

  return (
    <div className="backup-manager">
      <div className="backup-header">
        <h2>Data Backup & Recovery</h2>
        <p>Create secure backups of your mental wellbeing data and restore from previous backups.</p>
      </div>

      {error && (
        <div className="alert alert-error">
          <strong>Error:</strong> {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <strong>Success:</strong> {success}
        </div>
      )}

      <div className="backup-actions">
        <button 
          onClick={createBackup} 
          disabled={loading}
          className="btn btn-primary"
        >
          {loading ? 'Creating...' : 'Create New Backup'}
        </button>
      </div>

      <div className="backup-list">
        <h3>Available Backups</h3>
        
        {loading && backups.length === 0 ? (
          <div className="loading">Loading backups...</div>
        ) : backups.length === 0 ? (
          <div className="no-backups">
            <p>No backups found. Create your first backup to get started.</p>
          </div>
        ) : (
          <div className="backup-grid">
            {backups.map((backup) => (
              <div key={backup.backupId} className="backup-card">
                <div className="backup-info">
                  <div className="backup-date">
                    <strong>{formatDate(backup.metadata.timestamp)}</strong>
                  </div>
                  <div className="backup-details">
                    <p><strong>Version:</strong> {backup.metadata.version}</p>
                    <p><strong>Data Types:</strong> {formatDataTypes(backup.metadata.dataTypes)}</p>
                    <p><strong>Backup ID:</strong> {backup.backupId}</p>
                  </div>
                </div>
                <div className="backup-actions">
                  <button 
                    onClick={() => restoreBackup(backup.backupId)}
                    disabled={loading}
                    className="btn btn-secondary"
                  >
                    {loading ? 'Restoring...' : 'Restore'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="backup-info-section">
        <h3>About Backups</h3>
        <ul>
          <li><strong>Encrypted:</strong> All backups are encrypted for security</li>
          <li><strong>Complete:</strong> Includes all your mood entries, screen time data, insights, and recommendations</li>
          <li><strong>Automatic Cleanup:</strong> Old backups are automatically removed after 30 days</li>
          <li><strong>Restore Safety:</strong> Restoring will merge data, not overwrite completely</li>
        </ul>
      </div>

      <style jsx>{`
        .backup-manager {
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
        }

        .backup-header {
          text-align: center;
          margin-bottom: 30px;
        }

        .backup-header h2 {
          color: var(--text-primary);
          margin-bottom: 10px;
        }

        .backup-header p {
          color: var(--text-secondary);
          font-size: 14px;
        }

        .alert {
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 20px;
          font-size: 14px;
        }

        .alert-error {
          background-color: var(--error-bg, #fee);
          color: var(--error-text, #c53030);
          border: 1px solid var(--error-border, #fed7d7);
        }

        .alert-success {
          background-color: var(--success-bg, #f0fff4);
          color: var(--success-text, #22543d);
          border: 1px solid var(--success-border, #9ae6b4);
        }

        .backup-actions {
          text-align: center;
          margin-bottom: 30px;
        }

        .btn {
          padding: 12px 24px;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .btn-primary {
          background-color: var(--primary-color, #3182ce);
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          background-color: var(--primary-hover, #2c5aa0);
        }

        .btn-secondary {
          background-color: var(--secondary-color, #718096);
          color: white;
        }

        .btn-secondary:hover:not(:disabled) {
          background-color: var(--secondary-hover, #4a5568);
        }

        .backup-list h3 {
          color: var(--text-primary);
          margin-bottom: 20px;
        }

        .loading, .no-backups {
          text-align: center;
          padding: 40px;
          color: var(--text-secondary);
        }

        .backup-grid {
          display: grid;
          gap: 16px;
        }

        .backup-card {
          border: 1px solid var(--border-color, #e2e8f0);
          border-radius: 12px;
          padding: 20px;
          background-color: var(--card-bg, white);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .backup-info {
          flex: 1;
        }

        .backup-date {
          font-size: 16px;
          color: var(--text-primary);
          margin-bottom: 8px;
        }

        .backup-details p {
          margin: 4px 0;
          font-size: 14px;
          color: var(--text-secondary);
        }

        .backup-card .backup-actions {
          margin: 0;
        }

        .backup-info-section {
          margin-top: 40px;
          padding: 20px;
          background-color: var(--info-bg, #f7fafc);
          border-radius: 12px;
        }

        .backup-info-section h3 {
          color: var(--text-primary);
          margin-bottom: 16px;
        }

        .backup-info-section ul {
          list-style: none;
          padding: 0;
        }

        .backup-info-section li {
          padding: 8px 0;
          color: var(--text-secondary);
          font-size: 14px;
        }

        @media (max-width: 768px) {
          .backup-manager {
            padding: 16px;
          }

          .backup-card {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }

          .backup-card .backup-actions {
            text-align: center;
          }
        }
      `}</style>
    </div>
  );
};