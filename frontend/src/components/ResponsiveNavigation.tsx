import React, { useState, useEffect, useRef } from 'react';
import { useScreenSize } from './ResponsiveContainer';

interface NavigationItem {
  id: string;
  label: string;
  icon?: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  priority?: 'primary' | 'secondary' | 'tertiary';
}

interface ResponsiveNavigationProps {
  items: NavigationItem[];
  className?: string;
  variant?: 'tabs' | 'pills' | 'buttons';
  orientation?: 'horizontal' | 'vertical' | 'auto';
  showLabels?: {
    mobile?: boolean;
    tablet?: boolean;
    desktop?: boolean;
  };
  collapsible?: boolean;
  maxVisibleItems?: {
    mobile?: number;
    tablet?: number;
    desktop?: number;
  };
}

export const ResponsiveNavigation: React.FC<ResponsiveNavigationProps> = ({
  items,
  className = '',
  variant = 'tabs',
  orientation = 'auto',
  showLabels = { mobile: false, tablet: true, desktop: true },
  collapsible = true,
  maxVisibleItems = { mobile: 3, tablet: 5, desktop: 10 },
}) => {
  const screenSize = useScreenSize();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showOverflow, setShowOverflow] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  // Determine current settings based on screen size
  const currentShowLabels = screenSize.isMobile 
    ? showLabels.mobile 
    : screenSize.isTablet 
    ? showLabels.tablet 
    : showLabels.desktop;

  const currentMaxItems = screenSize.isMobile 
    ? maxVisibleItems.mobile 
    : screenSize.isTablet 
    ? maxVisibleItems.tablet 
    : maxVisibleItems.desktop;

  const currentOrientation = orientation === 'auto' 
    ? (screenSize.isMobile ? 'horizontal' : 'horizontal')
    : orientation;

  // Filter items based on priority for mobile
  const filteredItems = screenSize.isMobile 
    ? items.filter(item => item.priority !== 'tertiary')
    : items;

  // Split items into visible and overflow
  const visibleItems = filteredItems.slice(0, currentMaxItems);
  const overflowItems = filteredItems.slice(currentMaxItems || filteredItems.length);

  // Handle overflow menu
  const toggleOverflow = () => {
    setShowOverflow(!showOverflow);
  };

  // Close overflow menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setShowOverflow(false);
      }
    };

    if (showOverflow) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showOverflow]);

  // Handle keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent, item: NavigationItem) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!item.disabled) {
        item.onClick();
      }
    }
  };

  const navClasses = [
    'responsive-navigation',
    className,
    `variant-${variant}`,
    `orientation-${currentOrientation}`,
    screenSize.isMobile ? 'mobile-nav' : '',
    screenSize.isTablet ? 'tablet-nav' : '',
    screenSize.isDesktop ? 'desktop-nav' : '',
    screenSize.isTouch ? 'touch-nav' : '',
    isCollapsed ? 'collapsed' : '',
  ].filter(Boolean).join(' ');

  return (
    <nav ref={navRef} className={navClasses} role="navigation">
      <div className="nav-container">
        <div className="nav-items">
          {visibleItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${item.active ? 'active' : ''} ${item.disabled ? 'disabled' : ''}`}
              onClick={item.onClick}
              onKeyDown={(e) => handleKeyDown(e, item)}
              disabled={item.disabled}
              aria-current={item.active ? 'page' : undefined}
              role="tab"
              aria-selected={item.active}
            >
              {item.icon && (
                <span className="nav-icon" aria-hidden="true">
                  {item.icon}
                </span>
              )}
              {currentShowLabels && (
                <span className="nav-label">
                  {item.label}
                </span>
              )}
              {!currentShowLabels && (
                <span className="sr-only">
                  {item.label}
                </span>
              )}
            </button>
          ))}

          {/* Overflow menu button */}
          {overflowItems.length > 0 && (
            <div className="nav-overflow">
              <button
                className={`nav-item overflow-toggle ${showOverflow ? 'active' : ''}`}
                onClick={toggleOverflow}
                aria-expanded={showOverflow}
                aria-haspopup="menu"
                aria-label="More navigation options"
              >
                <span className="nav-icon" aria-hidden="true">⋯</span>
                {currentShowLabels && <span className="nav-label">More</span>}
              </button>

              {/* Overflow menu */}
              {showOverflow && (
                <div className="overflow-menu" role="menu">
                  {overflowItems.map((item) => (
                    <button
                      key={item.id}
                      className={`overflow-item ${item.active ? 'active' : ''} ${item.disabled ? 'disabled' : ''}`}
                      onClick={() => {
                        item.onClick();
                        setShowOverflow(false);
                      }}
                      disabled={item.disabled}
                      role="menuitem"
                    >
                      {item.icon && (
                        <span className="nav-icon" aria-hidden="true">
                          {item.icon}
                        </span>
                      )}
                      <span className="nav-label">
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Collapse toggle for mobile */}
        {collapsible && screenSize.isMobile && (
          <button
            className="collapse-toggle"
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-expanded={!isCollapsed}
            aria-label="Toggle navigation menu"
          >
            <span className="hamburger-icon">
              <span></span>
              <span></span>
              <span></span>
            </span>
          </button>
        )}
      </div>

      <style>{`
        .responsive-navigation {
          width: 100%;
          background: var(--bg-primary);
          border: 1px solid var(--border-primary);
          border-radius: 8px;
          box-shadow: var(--shadow-sm);
        }

        .nav-container {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--spacing-sm);
          position: relative;
        }

        .nav-items {
          display: flex;
          align-items: center;
          gap: var(--spacing-xs);
          flex: 1;
        }

        .nav-item {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--spacing-xs);
          padding: var(--spacing-sm) var(--spacing-md);
          border: none;
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          font-size: var(--font-size-sm);
          font-weight: 500;
          transition: all 0.2s ease;
          border-radius: 6px;
          min-height: 44px;
          white-space: nowrap;
          position: relative;
        }

        .nav-item:hover:not(:disabled) {
          background: var(--hover-bg);
          color: var(--text-primary);
        }

        .nav-item:focus-visible {
          outline: 2px solid var(--border-focus);
          outline-offset: 2px;
        }

        .nav-item.active {
          color: var(--color-primary);
          background: var(--color-primary-light);
          font-weight: 600;
        }

        .nav-item.disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .nav-icon {
          font-size: 1.1rem;
          flex-shrink: 0;
          line-height: 1;
        }

        .nav-label {
          font-size: inherit;
          line-height: 1.2;
        }

        /* Variant styles */
        .variant-tabs .nav-item {
          border-bottom: 2px solid transparent;
          border-radius: 0;
        }

        .variant-tabs .nav-item.active {
          border-bottom-color: var(--color-primary);
          background: transparent;
        }

        .variant-pills .nav-item {
          border-radius: 20px;
        }

        .variant-buttons .nav-item {
          border: 1px solid var(--border-primary);
          background: var(--button-secondary-bg);
        }

        .variant-buttons .nav-item.active {
          background: var(--color-primary);
          color: var(--text-inverse);
          border-color: var(--color-primary);
        }

        /* Orientation styles */
        .orientation-vertical .nav-items {
          flex-direction: column;
          align-items: stretch;
        }

        .orientation-vertical .nav-item {
          justify-content: flex-start;
          width: 100%;
        }

        /* Overflow menu */
        .nav-overflow {
          position: relative;
        }

        .overflow-menu {
          position: absolute;
          top: 100%;
          right: 0;
          background: var(--bg-primary);
          border: 1px solid var(--border-primary);
          border-radius: 8px;
          box-shadow: var(--shadow-lg);
          z-index: 1000;
          min-width: 200px;
          padding: var(--spacing-xs);
          margin-top: var(--spacing-xs);
        }

        .overflow-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
          width: 100%;
          padding: var(--spacing-sm) var(--spacing-md);
          border: none;
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          font-size: var(--font-size-sm);
          border-radius: 6px;
          min-height: 40px;
          text-align: left;
          transition: all 0.2s ease;
        }

        .overflow-item:hover:not(:disabled) {
          background: var(--hover-bg);
          color: var(--text-primary);
        }

        .overflow-item.active {
          color: var(--color-primary);
          background: var(--color-primary-light);
        }

        /* Collapse toggle */
        .collapse-toggle {
          display: none;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          width: 44px;
          height: 44px;
          background: none;
          border: none;
          cursor: pointer;
          padding: 8px;
          border-radius: 4px;
          transition: background-color 0.2s ease;
        }

        .collapse-toggle:hover {
          background: var(--hover-bg);
        }

        .collapse-toggle:focus-visible {
          outline: 2px solid var(--border-focus);
          outline-offset: 2px;
        }

        .hamburger-icon {
          display: flex;
          flex-direction: column;
          width: 20px;
          height: 16px;
          justify-content: space-between;
        }

        .hamburger-icon span {
          width: 100%;
          height: 2px;
          background: var(--text-primary);
          border-radius: 1px;
          transition: all 0.3s ease;
        }

        .collapsed .hamburger-icon span:nth-child(1) {
          transform: rotate(45deg) translate(5px, 5px);
        }

        .collapsed .hamburger-icon span:nth-child(2) {
          opacity: 0;
        }

        .collapsed .hamburger-icon span:nth-child(3) {
          transform: rotate(-45deg) translate(7px, -6px);
        }

        /* Mobile responsive design */
        @media (max-width: 767px) {
          .mobile-nav .nav-items {
            gap: var(--spacing-xs);
          }

          .mobile-nav .nav-item {
            padding: var(--spacing-sm);
            min-width: 44px;
            flex-direction: column;
            gap: 4px;
          }

          .mobile-nav .nav-icon {
            font-size: 1.25rem;
          }

          .mobile-nav .nav-label {
            font-size: 0.6875rem;
            line-height: 1.1;
          }

          .mobile-nav .collapse-toggle {
            display: flex;
          }

          .mobile-nav.collapsed .nav-items {
            display: none;
          }

          .overflow-menu {
            right: auto;
            left: 0;
            width: 100%;
            max-width: 300px;
          }
        }

        /* Touch-friendly enhancements */
        .touch-nav .nav-item {
          min-height: 48px;
          min-width: 48px;
          padding: var(--spacing-md);
        }

        .touch-nav .nav-item:active {
          background: var(--active-bg);
          transform: scale(0.98);
          transition: all 0.1s ease;
        }

        .touch-nav .overflow-item {
          min-height: 48px;
          padding: var(--spacing-md);
        }

        .touch-nav .overflow-item:active {
          background: var(--active-bg);
          transform: scale(0.98);
          transition: all 0.1s ease;
        }

        /* Tablet responsive design */
        @media (max-width: 1023px) and (min-width: 768px) {
          .tablet-nav .nav-item {
            padding: var(--spacing-sm) var(--spacing-lg);
            font-size: var(--font-size-sm);
          }

          .tablet-nav .nav-icon {
            font-size: 1.1rem;
          }
        }

        /* Landscape orientation for mobile */
        @media (max-width: 767px) and (orientation: landscape) {
          .mobile-nav .nav-item {
            flex-direction: row;
            gap: var(--spacing-xs);
            min-height: 40px;
          }

          .mobile-nav .nav-icon {
            font-size: 1rem;
          }

          .mobile-nav .nav-label {
            font-size: var(--font-size-xs);
          }
        }

        /* High contrast mode */
        @media (prefers-contrast: high) {
          .nav-item {
            border: 1px solid var(--border-primary);
          }

          .nav-item.active {
            border-color: var(--color-primary);
            border-width: 2px;
          }
        }

        /* Reduced motion */
        @media (prefers-reduced-motion: reduce) {
          .nav-item,
          .overflow-item,
          .hamburger-icon span {
            transition: none;
          }
        }

        /* Print styles */
        @media print {
          .responsive-navigation {
            display: none;
          }
        }

        /* Screen reader only content */
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }
      `}</style>
    </nav>
  );
};

export default ResponsiveNavigation;