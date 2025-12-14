import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({ 
  className = '', 
  showLabel = false 
}) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className={`theme-toggle ${className}`}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      type="button"
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {theme === 'light' ? '🌙' : '☀️'}
      </span>
      {showLabel && (
        <span className="theme-toggle-label">
          {theme === 'light' ? 'Dark' : 'Light'} Mode
        </span>
      )}
      
      <style>{`
        .theme-toggle {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem;
          background: var(--button-secondary-bg);
          color: var(--button-secondary-text);
          border: 1px solid var(--border-primary);
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          transition: all 0.2s ease;
          min-width: 44px; /* WCAG touch target minimum */
          min-height: 44px;
          justify-content: center;
        }

        .theme-toggle:hover {
          background: var(--hover-bg);
          border-color: var(--border-secondary);
        }

        .theme-toggle:focus-visible {
          outline: 2px solid var(--border-focus);
          outline-offset: 2px;
        }

        .theme-toggle:active {
          background: var(--active-bg);
          transform: translateY(1px);
        }

        .theme-toggle-icon {
          font-size: 1.25rem;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .theme-toggle-label {
          white-space: nowrap;
        }

        /* Compact version for mobile */
        @media (max-width: 640px) {
          .theme-toggle {
            padding: 0.375rem;
            min-width: 40px;
            min-height: 40px;
          }
          
          .theme-toggle-icon {
            font-size: 1.125rem;
          }
          
          .theme-toggle-label {
            font-size: 0.75rem;
          }
        }

        /* High contrast mode */
        @media (prefers-contrast: high) {
          .theme-toggle {
            border-width: 2px;
          }
        }

        /* Reduced motion */
        @media (prefers-reduced-motion: reduce) {
          .theme-toggle {
            transition: none;
          }
          
          .theme-toggle:active {
            transform: none;
          }
        }
      `}</style>
    </button>
  );
};

export default ThemeToggle;