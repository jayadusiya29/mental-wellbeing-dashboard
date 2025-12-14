import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

interface ExportOptions {
  format: 'json' | 'csv';
  includePersonalInfo: boolean;
  dateRange?: {
    startDate: string;
    endDate: string;
  };
  dataTypes: ('mood' | 'screentime' | 'insights' | 'recommendations')[];
  encrypt: boolean;
}

interface ExportResult {
  success: boolean;
  exportId: string;
  data?: string;
  filename?: string;
  error?: string;
}

export const DataExport: React.FC = () => {
  const [options, setOptions] = useState<ExportOptions>({
    format: 'json',
    includePersonalInfo: true,
    dataTypes: ['mood', 'screentime', 'insights', 'recommendations'],
    encrypt: true
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [useDateRange, setUseDateRange] = useState(false);

  const handleExport = async (exportType: 'full' | 'anonymized' | 'research') => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      let endpoint = '/export/data';
      let exportOptions = { ...options };

      if (exportType === 'anonymized') {
        endpoint = '/export/anonymized';
        exportOptions.includePersonalInfo = false;
      } else if (exportType === 'research') {
        endpoint = '/export/research';
        // Research export has fixed options
        exportOptions = {
          format: 'json',
          includePersonalInfo: false,
          dataTypes: ['mood', 'screentime'],
          encrypt: true
        };
      }

      const response = await api.post(endpoint, exportOptions);
      
      if (response.data.success) {
        // Create and trigger download
        const blob = new Blob([response.data.data], {
          type: options.encrypt ? 'application/octet-stream' : 
                (options.format === 'json' ? 'application/json' : 'text/csv')
        });
        
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = response.data.filename || `export-${Date.now()}.${options.format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        setSuccess(`Export completed successfully! File: ${response.data.filename}`);
      } else {
        setError('Export failed: ' + response.data.error);
      }
    } catch (err) {
      setError('Export error: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleDataTypeChange = (dataType: string, checked: boolean) => {
    setOptions(prev => ({
      ...prev,
      dataTypes: checked 
        ? [...prev.dataTypes, dataType as any]
        : prev.dataTypes.filter(type => type !== dataType)
    }));
  };

  const handleDateRangeChange = (field: 'startDate' | 'endDate', value: string) => {
    setOptions(prev => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        [field]: value
      } as any
    }));
  };

  const toggleDateRange = (enabled: boolean) => {
    setUseDateRange(enabled);
    if (!enabled) {
      setOptions(prev => ({
        ...prev,
        dateRange: undefined
      }));
    } else {
      const today = new Date().toISOString().split('T')[0];
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setOptions(prev => ({
        ...prev,
        dateRange: {
          startDate: thirtyDaysAgo,
          endDate: today
        }
      }));
    }
  };

  return (
    <div className="data-export">
      <div className="export-header">
        <h2>Data Export</h2>
        <p>Export your mental wellbeing data in various formats for backup, analysis, or sharing.</p>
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

      <div className="export-options">
        <div className="option-group">
          <h3>Export Format</h3>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                value="json"
                checked={options.format === 'json'}
                onChange={(e) => setOptions(prev => ({ ...prev, format: e.target.value as 'json' }))}
              />
              JSON (Structured data, good for analysis)
            </label>
            <label>
              <input
                type="radio"
                value="csv"
                checked={options.format === 'csv'}
                onChange={(e) => setOptions(prev => ({ ...prev, format: e.target.value as 'csv' }))}
              />
              CSV (Spreadsheet format, good for Excel)
            </label>
          </div>
        </div>

        <div className="option-group">
          <h3>Data Types</h3>
          <div className="checkbox-group">
            {[
              { key: 'mood', label: 'Mood Entries' },
              { key: 'screentime', label: 'Screen Time Data' },
              { key: 'insights', label: 'Generated Insights' },
              { key: 'recommendations', label: 'Recommendations' }
            ].map(({ key, label }) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={options.dataTypes.includes(key as any)}
                  onChange={(e) => handleDataTypeChange(key, e.target.checked)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="option-group">
          <h3>Date Range</h3>
          <div className="checkbox-group">
            <label>
              <input
                type="checkbox"
                checked={useDateRange}
                onChange={(e) => toggleDateRange(e.target.checked)}
              />
              Limit to specific date range
            </label>
          </div>
          
          {useDateRange && (
            <div className="date-range">
              <div className="date-input">
                <label>Start Date:</label>
                <input
                  type="date"
                  value={options.dateRange?.startDate || ''}
                  onChange={(e) => handleDateRangeChange('startDate', e.target.value)}
                />
              </div>
              <div className="date-input">
                <label>End Date:</label>
                <input
                  type="date"
                  value={options.dateRange?.endDate || ''}
                  onChange={(e) => handleDateRangeChange('endDate', e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        <div className="option-group">
          <h3>Privacy & Security</h3>
          <div className="checkbox-group">
            <label>
              <input
                type="checkbox"
                checked={options.includePersonalInfo}
                onChange={(e) => setOptions(prev => ({ ...prev, includePersonalInfo: e.target.checked }))}
              />
              Include personal information (name, email)
            </label>
            <label>
              <input
                type="checkbox"
                checked={options.encrypt}
                onChange={(e) => setOptions(prev => ({ ...prev, encrypt: e.target.checked }))}
              />
              Encrypt exported data (recommended)
            </label>
          </div>
        </div>
      </div>

      <div className="export-actions">
        <div className="export-buttons">
          <button 
            onClick={() => handleExport('full')}
            disabled={loading || options.dataTypes.length === 0}
            className="btn btn-primary"
          >
            {loading ? 'Exporting...' : 'Export Full Data'}
          </button>
          
          <button 
            onClick={() => handleExport('anonymized')}
            disabled={loading || options.dataTypes.length === 0}
            className="btn btn-secondary"
          >
            {loading ? 'Exporting...' : 'Export Anonymized'}
          </button>
          
          <button 
            onClick={() => handleExport('research')}
            disabled={loading}
            className="btn btn-outline"
          >
            {loading ? 'Exporting...' : 'Export for Research'}
          </button>
        </div>
        
        <div className="export-descriptions">
          <div className="description">
            <strong>Full Data:</strong> Complete export with all selected data and personal information (if enabled).
          </div>
          <div className="description">
            <strong>Anonymized:</strong> Export without personal identifiers, suitable for sharing or analysis.
          </div>
          <div className="description">
            <strong>Research:</strong> Heavily anonymized with statistical noise added for privacy protection.
          </div>
        </div>
      </div>

      <div className="export-info">
        <h3>Export Information</h3>
        <ul>
          <li><strong>Encryption:</strong> When enabled, files are encrypted and require decryption to read</li>
          <li><strong>File Formats:</strong> JSON preserves data structure, CSV is compatible with spreadsheets</li>
          <li><strong>Privacy:</strong> Anonymized exports remove personal identifiers for safe sharing</li>
          <li><strong>Research Data:</strong> Includes statistical noise to protect individual privacy</li>
          <li><strong>Date Ranges:</strong> Limit exports to specific time periods for focused analysis</li>
        </ul>
      </div>

      <style jsx>{`
        .data-export {
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
        }

        .export-header {
          text-align: center;
          margin-bottom: 30px;
        }

        .export-header h2 {
          color: var(--text-primary);
          margin-bottom: 10px;
        }

        .export-header p {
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

        .export-options {
          margin-bottom: 30px;
        }

        .option-group {
          margin-bottom: 24px;
          padding: 20px;
          border: 1px solid var(--border-color, #e2e8f0);
          border-radius: 12px;
          background-color: var(--card-bg, white);
        }

        .option-group h3 {
          color: var(--text-primary);
          margin-bottom: 16px;
          font-size: 16px;
        }

        .radio-group, .checkbox-group {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .radio-group label, .checkbox-group label {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
          font-size: 14px;
          cursor: pointer;
        }

        .radio-group input, .checkbox-group input {
          margin: 0;
        }

        .date-range {
          margin-top: 16px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .date-input {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .date-input label {
          font-size: 14px;
          color: var(--text-primary);
          font-weight: 500;
        }

        .date-input input {
          padding: 8px 12px;
          border: 1px solid var(--border-color, #e2e8f0);
          border-radius: 6px;
          font-size: 14px;
        }

        .export-actions {
          margin-bottom: 30px;
        }

        .export-buttons {
          display: flex;
          gap: 12px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }

        .btn {
          padding: 12px 24px;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          flex: 1;
          min-width: 150px;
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

        .btn-outline {
          background-color: transparent;
          color: var(--primary-color, #3182ce);
          border: 1px solid var(--primary-color, #3182ce);
        }

        .btn-outline:hover:not(:disabled) {
          background-color: var(--primary-color, #3182ce);
          color: white;
        }

        .export-descriptions {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .description {
          font-size: 13px;
          color: var(--text-secondary);
          padding: 8px 12px;
          background-color: var(--info-bg, #f7fafc);
          border-radius: 6px;
        }

        .export-info {
          padding: 20px;
          background-color: var(--info-bg, #f7fafc);
          border-radius: 12px;
        }

        .export-info h3 {
          color: var(--text-primary);
          margin-bottom: 16px;
        }

        .export-info ul {
          list-style: none;
          padding: 0;
        }

        .export-info li {
          padding: 6px 0;
          color: var(--text-secondary);
          font-size: 14px;
        }

        @media (max-width: 768px) {
          .data-export {
            padding: 16px;
          }

          .export-buttons {
            flex-direction: column;
          }

          .btn {
            min-width: auto;
          }

          .date-range {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};