import React, { useState } from 'react';
import ScreenTimeEntryForm from './ScreenTimeEntryForm';
import ScreenTimeEntryList from './ScreenTimeEntryList';
import { ScreenTimeEntry } from '../types';
import { ResponsiveContainer } from './ResponsiveContainer';

const ScreenTimeTracker: React.FC = () => {
  const [selectedEntry, setSelectedEntry] = useState<ScreenTimeEntry | undefined>();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [activeTab, setActiveTab] = useState<'add' | 'history'>('add');

  const handleEntryCreated = (entry: ScreenTimeEntry) => {
    console.log('Screen time entry created:', entry);
    setRefreshTrigger(prev => prev + 1);
    setActiveTab('history'); // Switch to history tab after creating
  };

  const handleEntryUpdated = (entry: ScreenTimeEntry) => {
    console.log('Screen time entry updated:', entry);
    setSelectedEntry(undefined); // Clear selection
    setRefreshTrigger(prev => prev + 1);
    setActiveTab('history'); // Switch to history tab after updating
  };

  const handleEntrySelect = (entry: ScreenTimeEntry) => {
    setSelectedEntry(entry);
    setActiveTab('add'); // Switch to form tab for editing
  };

  const handleEntryDeleted = (entryId: number) => {
    console.log('Screen time entry deleted:', entryId);
    if (selectedEntry && selectedEntry.id === entryId) {
      setSelectedEntry(undefined);
    }
  };

  const handleCancelEdit = () => {
    setSelectedEntry(undefined);
  };

  return (
    <ResponsiveContainer className="screen-time-tracker" prioritizeContent={true}>
      <div className="tracker-header">
        <h2 className="tracker-title">Screen Time Tracker</h2>
        <p className="tracker-description">Track your daily social media usage and monitor patterns over time.</p>
      </div>

      <div className="tab-navigation">
        <button
          className={`tab-button ${activeTab === 'add' ? 'active' : ''}`}
          onClick={() => setActiveTab('add')}
          aria-selected={activeTab === 'add'}
          role="tab"
        >
          <span className="tab-icon">📱</span>
          <span className="tab-text">{selectedEntry ? 'Edit Entry' : 'Add Entry'}</span>
        </button>
        <button
          className={`tab-button ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
          aria-selected={activeTab === 'history'}
          role="tab"
        >
          <span className="tab-icon">📊</span>
          <span className="tab-text">History</span>
        </button>
      </div>

      <div className="tab-content" role="tabpanel">
        {activeTab === 'add' && (
          <div className="form-section">
            {selectedEntry && (
              <div className="edit-notice">
                <div className="edit-info">
                  <span className="edit-icon">✏️</span>
                  <p>Editing entry for {new Date(selectedEntry.date).toLocaleDateString()}</p>
                </div>
                <button onClick={handleCancelEdit} className="cancel-edit">
                  Cancel Edit
                </button>
              </div>
            )}
            <ScreenTimeEntryForm
              onEntryCreated={handleEntryCreated}
              onEntryUpdated={handleEntryUpdated}
              existingEntry={selectedEntry}
            />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="history-section">
            <ScreenTimeEntryList
              onEntrySelect={handleEntrySelect}
              onEntryDeleted={handleEntryDeleted}
              refreshTrigger={refreshTrigger}
            />
          </div>
        )}
      </div>

      <div className="tracker-tip secondary-content">
        <span className="tip-icon">💡</span>
        <p className="tip-text">
          <span className="tip-title">Tip:</span> Consistent tracking helps identify usage patterns.
          <span className="desktop-only"> Consider setting daily reminders to log your screen time.</span>
        </p>
      </div>

      <style>{`
        .screen-time-tracker {
          max-width: 1000px;
        }

        .tracker-header {
          text-align: center;
          margin-bottom: var(--spacing-2xl);
        }

        .tracker-title {
          color: var(--text-primary);
          margin: 0 0 var(--spacing-sm) 0;
          font-size: var(--font-size-3xl);
          font-weight: 700;
          line-height: 1.2;
        }

        .tracker-description {
          color: var(--text-secondary);
          font-size: var(--font-size-lg);
          margin: 0;
          line-height: 1.6;
        }

        .tab-navigation {
          display: flex;
          border-bottom: 1px solid var(--border-primary);
          margin-bottom: var(--spacing-2xl);
          background: var(--bg-primary);
          border-radius: 8px 8px 0 0;
          overflow: hidden;
        }

        .tab-button {
          flex: 1;
          padding: var(--spacing-lg) var(--spacing-xl);
          border: none;
          background: transparent;
          cursor: pointer;
          font-size: var(--font-size-base);
          font-weight: 500;
          color: var(--text-secondary);
          border-bottom: 3px solid transparent;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--spacing-sm);
          min-height: 48px;
        }

        .tab-button:hover {
          background: var(--hover-bg);
          color: var(--text-primary);
        }

        .tab-button:focus-visible {
          outline: 2px solid var(--border-focus);
          outline-offset: -2px;
        }

        .tab-button.active {
          color: var(--color-primary);
          border-bottom-color: var(--color-primary);
          background: var(--color-primary-light);
          font-weight: 600;
        }

        .tab-icon {
          font-size: 1.1rem;
          flex-shrink: 0;
        }

        .tab-text {
          white-space: nowrap;
        }

        .tab-content {
          background: var(--card-bg);
          border-radius: 8px;
          padding: var(--spacing-2xl);
          box-shadow: var(--shadow-md);
          border: 1px solid var(--card-border);
          margin-bottom: var(--spacing-2xl);
          min-height: 400px;
        }

        .edit-notice {
          background: var(--color-primary-light);
          border: 1px solid var(--color-primary);
          border-radius: 8px;
          padding: var(--spacing-lg);
          margin-bottom: var(--spacing-xl);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: var(--spacing-md);
        }

        .edit-info {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
        }

        .edit-icon {
          font-size: 1.1rem;
          flex-shrink: 0;
        }

        .edit-notice p {
          margin: 0;
          color: var(--color-primary-dark);
          font-weight: 500;
          font-size: var(--font-size-sm);
        }

        .cancel-edit {
          background: var(--text-tertiary);
          color: var(--text-inverse);
          border: none;
          padding: var(--spacing-sm) var(--spacing-md);
          border-radius: 6px;
          cursor: pointer;
          font-size: var(--font-size-sm);
          font-weight: 500;
          transition: background-color 0.2s ease;
          min-height: 36px;
          white-space: nowrap;
        }

        .cancel-edit:hover {
          background: var(--text-secondary);
        }

        .cancel-edit:focus-visible {
          outline: 2px solid var(--border-focus);
          outline-offset: 2px;
        }

        .tracker-tip {
          padding: var(--spacing-lg);
          background: var(--bg-tertiary);
          border-radius: 8px;
          border: 1px solid var(--border-primary);
          display: flex;
          align-items: flex-start;
          gap: var(--spacing-md);
        }

        .tip-icon {
          font-size: 1.25rem;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .tip-text {
          margin: 0;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
          line-height: 1.5;
        }

        .tip-title {
          font-weight: 600;
          color: var(--text-primary);
        }

        /* Tablet responsive design (768px - 1023px) */
        @media (max-width: 1023px) and (min-width: 768px) {
          .tracker-title {
            font-size: var(--font-size-2xl);
          }
          
          .tracker-description {
            font-size: var(--font-size-base);
          }
          
          .tab-content {
            padding: var(--spacing-xl);
          }
          
          .tab-button {
            padding: var(--spacing-md) var(--spacing-lg);
            font-size: var(--font-size-sm);
          }
        }

        /* Mobile responsive design (481px - 767px) */
        @media (max-width: 767px) and (min-width: 481px) {
          .tracker-header {
            margin-bottom: var(--spacing-xl);
          }
          
          .tracker-title {
            font-size: var(--font-size-xl);
          }
          
          .tracker-description {
            font-size: var(--font-size-base);
          }
          
          .tab-navigation {
            margin-bottom: var(--spacing-xl);
          }
          
          .tab-button {
            padding: var(--spacing-md) var(--spacing-lg);
            font-size: var(--font-size-sm);
            flex-direction: column;
            gap: var(--spacing-xs);
            min-height: 60px;
          }
          
          .tab-icon {
            font-size: 1.25rem;
          }
          
          .tab-text {
            font-size: var(--font-size-xs);
          }
          
          .tab-content {
            padding: var(--spacing-lg);
            margin-bottom: var(--spacing-lg);
            min-height: 300px;
          }
          
          .edit-notice {
            flex-direction: column;
            align-items: flex-start;
            gap: var(--spacing-sm);
          }
          
          .tracker-tip {
            padding: var(--spacing-md);
          }
        }

        /* Small mobile responsive design (320px - 480px) */
        @media (max-width: 480px) {
          .tracker-header {
            margin-bottom: var(--spacing-lg);
          }
          
          .tracker-title {
            font-size: var(--font-size-lg);
          }
          
          .tracker-description {
            font-size: var(--font-size-sm);
          }
          
          .tab-navigation {
            margin-bottom: var(--spacing-lg);
            border-radius: 6px 6px 0 0;
          }
          
          .tab-button {
            padding: var(--spacing-sm) var(--spacing-md);
            font-size: var(--font-size-xs);
            flex-direction: column;
            gap: 4px;
            min-height: 56px;
          }
          
          .tab-icon {
            font-size: 1.1rem;
          }
          
          .tab-text {
            font-size: 0.6875rem;
            line-height: 1.2;
          }
          
          .tab-content {
            padding: var(--spacing-md);
            margin-bottom: var(--spacing-md);
            border-radius: 6px;
            min-height: 250px;
          }
          
          .edit-notice {
            padding: var(--spacing-md);
            flex-direction: column;
            align-items: stretch;
            text-align: center;
          }
          
          .edit-info {
            justify-content: center;
          }
          
          .cancel-edit {
            width: 100%;
            margin-top: var(--spacing-sm);
          }
          
          .tracker-tip {
            padding: var(--spacing-sm);
            flex-direction: column;
            text-align: center;
            gap: var(--spacing-xs);
          }
          
          .tip-icon {
            font-size: 1.5rem;
            margin-top: 0;
          }
          
          .tip-text {
            font-size: var(--font-size-xs);
          }
        }

        /* Extra small mobile (below 320px) */
        @media (max-width: 319px) {
          .tracker-title {
            font-size: var(--font-size-base);
          }
          
          .tracker-description {
            font-size: var(--font-size-xs);
          }
          
          .tab-button {
            padding: var(--spacing-xs) var(--spacing-sm);
            min-height: 48px;
          }
          
          .tab-text {
            font-size: 0.625rem;
          }
          
          .tab-content {
            padding: var(--spacing-sm);
            min-height: 200px;
          }
        }

        /* Touch-friendly enhancements */
        @media (hover: none) and (pointer: coarse) {
          .tab-button {
            min-height: 48px;
            padding: var(--spacing-md) var(--spacing-lg);
          }
          
          .tab-button:active {
            background: var(--active-bg);
            transform: scale(0.98);
            transition: all 0.1s ease;
          }
          
          .cancel-edit {
            min-height: 44px;
            padding: var(--spacing-md) var(--spacing-lg);
          }
          
          .cancel-edit:active {
            background: var(--active-bg);
            transform: scale(0.98);
            transition: all 0.1s ease;
          }
        }

        /* Landscape orientation for mobile */
        @media (max-width: 767px) and (orientation: landscape) {
          .tracker-header {
            margin-bottom: var(--spacing-lg);
          }
          
          .tracker-title {
            font-size: var(--font-size-xl);
          }
          
          .tab-button {
            flex-direction: row;
            min-height: 44px;
            padding: var(--spacing-sm) var(--spacing-lg);
          }
          
          .tab-icon {
            font-size: 1rem;
          }
          
          .tab-text {
            font-size: var(--font-size-sm);
          }
          
          .tab-content {
            padding: var(--spacing-lg);
            min-height: 250px;
          }
          
          .edit-notice {
            flex-direction: row;
            align-items: center;
          }
        }

        /* Print styles */
        @media print {
          .tab-navigation {
            display: none;
          }
          
          .tracker-tip {
            display: none;
          }
          
          .edit-notice {
            display: none;
          }
        }
      `}</style>
    </ResponsiveContainer>
  );
};

export default ScreenTimeTracker;