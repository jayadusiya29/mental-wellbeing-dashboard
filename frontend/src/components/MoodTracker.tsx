import React, { useState } from 'react';
import { MoodEntryForm } from './MoodEntryForm';
import { MoodEntryList } from './MoodEntryList';
import { MoodEntry } from '../types';
import { ResponsiveContainer } from './ResponsiveContainer';

export const MoodTracker: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'add' | 'history'>('add');
  const [editingEntry, setEditingEntry] = useState<MoodEntry | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleEntrySuccess = (_entry: MoodEntry) => {
    // Refresh the list and switch to history tab
    setRefreshTrigger(prev => prev + 1);
    setEditingEntry(null);
    setActiveTab('history');
  };

  const handleEditEntry = (entry: MoodEntry) => {
    setEditingEntry(entry);
    setActiveTab('add');
  };

  const handleCancelEdit = () => {
    setEditingEntry(null);
  };

  return (
    <ResponsiveContainer className="mood-tracker" prioritizeContent={true}>
      <header className="tracker-header">
        <h1 className="tracker-title">
          Mood Tracker
        </h1>
        <p className="tracker-description">
          Track your daily mood and discover patterns in your emotional well-being
        </p>
      </header>

      {/* Tab Navigation */}
      <div className="tab-navigation">
        <button
          onClick={() => {
            setActiveTab('add');
            if (!editingEntry) setEditingEntry(null);
          }}
          className={`tab-button ${activeTab === 'add' ? 'active' : ''}`}
          aria-selected={activeTab === 'add'}
          role="tab"
        >
          <span className="tab-icon">✏️</span>
          <span className="tab-text">{editingEntry ? 'Edit Entry' : 'Add Entry'}</span>
        </button>
        
        <button
          onClick={() => {
            setActiveTab('history');
            setEditingEntry(null);
          }}
          className={`tab-button ${activeTab === 'history' ? 'active' : ''}`}
          aria-selected={activeTab === 'history'}
          role="tab"
        >
          <span className="tab-icon">📊</span>
          <span className="tab-text">History</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content" role="tabpanel">
        {activeTab === 'add' ? (
          <MoodEntryForm
            existingEntry={editingEntry || undefined}
            onSuccess={handleEntrySuccess}
            onCancel={editingEntry ? handleCancelEdit : undefined}
          />
        ) : (
          <MoodEntryList
            onEditEntry={handleEditEntry}
            refreshTrigger={refreshTrigger}
          />
        )}
      </div>

      {/* Quick Stats */}
      <div className="tracker-tip secondary-content">
        <span className="tip-icon">💡</span>
        <p className="tip-text">
          <span className="tip-title">Tip:</span> Regular mood tracking helps identify patterns and triggers that affect your emotional well-being.
          <span className="desktop-only"> Try to log your mood at the same time each day for the most accurate insights.</span>
        </p>
      </div>

      <style>{`
        .mood-tracker {
          max-width: 800px;
        }

        .tracker-header {
          text-align: center;
          margin-bottom: var(--spacing-2xl);
        }

        .tracker-title {
          margin: 0 0 var(--spacing-sm) 0;
          color: var(--text-primary);
          font-size: var(--font-size-3xl);
          font-weight: 700;
          line-height: 1.2;
        }

        .tracker-description {
          margin: 0;
          color: var(--text-secondary);
          font-size: var(--font-size-lg);
          line-height: 1.6;
        }

        .tab-navigation {
          display: flex;
          margin-bottom: var(--spacing-2xl);
          border-bottom: 1px solid var(--border-primary);
          background: var(--bg-primary);
          border-radius: 8px 8px 0 0;
          overflow: hidden;
        }

        .tab-button {
          flex: 1;
          padding: var(--spacing-lg) var(--spacing-xl);
          border: none;
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          font-size: var(--font-size-base);
          font-weight: 500;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--spacing-sm);
          min-height: 48px;
          border-bottom: 3px solid transparent;
          position: relative;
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
        }
      `}</style>
    </ResponsiveContainer>
  );
};