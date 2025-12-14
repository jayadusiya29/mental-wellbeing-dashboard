import React, { ReactNode } from 'react';
import { useScreenSize } from './ResponsiveContainer';

interface ResponsiveLayoutProps {
  children: ReactNode;
  className?: string;
  priority?: 'primary' | 'secondary' | 'tertiary';
  showOnMobile?: boolean;
  showOnTablet?: boolean;
  showOnDesktop?: boolean;
  mobileOrder?: number;
  tabletOrder?: number;
  desktopOrder?: number;
}

export const ResponsiveLayout: React.FC<ResponsiveLayoutProps> = ({
  children,
  className = '',
  priority = 'primary',
  showOnMobile = true,
  showOnTablet = true,
  showOnDesktop = true,
  mobileOrder,
  tabletOrder,
  desktopOrder,
}) => {
  const screenSize = useScreenSize();

  // Determine visibility based on screen size and props
  const shouldShow = () => {
    if (screenSize.isMobile && !showOnMobile) return false;
    if (screenSize.isTablet && !showOnTablet) return false;
    if (screenSize.isDesktop && !showOnDesktop) return false;
    return true;
  };

  // Determine order based on screen size
  const getOrder = () => {
    if (screenSize.isMobile && mobileOrder !== undefined) return mobileOrder;
    if (screenSize.isTablet && tabletOrder !== undefined) return tabletOrder;
    if (screenSize.isDesktop && desktopOrder !== undefined) return desktopOrder;
    return 0;
  };

  if (!shouldShow()) {
    return null;
  }

  const layoutClasses = [
    'responsive-layout-item',
    className,
    `priority-${priority}`,
    screenSize.isMobile ? 'mobile-visible' : '',
    screenSize.isTablet ? 'tablet-visible' : '',
    screenSize.isDesktop ? 'desktop-visible' : '',
  ].filter(Boolean).join(' ');

  return (
    <div 
      className={layoutClasses}
      style={{ order: getOrder() }}
    >
      {children}
      
      <style>{`
        .responsive-layout-item {
          width: 100%;
          box-sizing: border-box;
        }

        /* Priority-based styling */
        .priority-primary {
          /* Always visible, highest importance */
        }

        .priority-secondary {
          /* May be hidden on very small screens */
        }

        .priority-tertiary {
          /* Hidden on mobile, reduced on tablet */
        }

        /* Mobile-specific hiding for low priority items */
        @media (max-width: 480px) {
          .priority-tertiary {
            display: none !important;
          }
          
          .priority-secondary.mobile-deprioritize {
            opacity: 0.7;
            font-size: 0.9em;
          }
        }

        /* Tablet-specific adjustments */
        @media (max-width: 1023px) and (min-width: 768px) {
          .priority-tertiary {
            opacity: 0.8;
            font-size: 0.95em;
          }
        }

        /* Responsive spacing adjustments */
        .mobile-visible {
          margin-bottom: var(--spacing-md);
        }

        .tablet-visible {
          margin-bottom: var(--spacing-lg);
        }

        .desktop-visible {
          margin-bottom: var(--spacing-xl);
        }

        /* Touch-friendly adjustments */
        @media (hover: none) and (pointer: coarse) {
          .responsive-layout-item {
            /* Ensure adequate spacing for touch targets */
            padding: var(--spacing-xs) 0;
          }
        }
      `}</style>
    </div>
  );
};

interface ResponsiveGridProps {
  children: ReactNode;
  className?: string;
  columns?: {
    mobile?: number;
    tablet?: number;
    desktop?: number;
  };
  gap?: {
    mobile?: string;
    tablet?: string;
    desktop?: string;
  };
  prioritizeContent?: boolean;
}

export const ResponsiveGrid: React.FC<ResponsiveGridProps> = ({
  children,
  className = '',
  columns = { mobile: 1, tablet: 2, desktop: 3 },
  gap = { mobile: 'var(--spacing-md)', tablet: 'var(--spacing-lg)', desktop: 'var(--spacing-xl)' },
  prioritizeContent = false,
}) => {
  const screenSize = useScreenSize();

  const gridClasses = [
    'responsive-grid',
    className,
    prioritizeContent ? 'prioritize-content' : '',
    screenSize.isMobile ? 'mobile-grid' : '',
    screenSize.isTablet ? 'tablet-grid' : '',
    screenSize.isDesktop ? 'desktop-grid' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={gridClasses}>
      {children}
      
      <style>{`
        .responsive-grid {
          display: grid;
          width: 100%;
          box-sizing: border-box;
        }

        /* Mobile grid (320px - 767px) */
        .mobile-grid {
          grid-template-columns: repeat(${columns.mobile || 1}, 1fr);
          gap: ${gap.mobile || 'var(--spacing-md)'};
        }

        /* Tablet grid (768px - 1023px) */
        .tablet-grid {
          grid-template-columns: repeat(${columns.tablet || 2}, 1fr);
          gap: ${gap.tablet || 'var(--spacing-lg)'};
        }

        /* Desktop grid (1024px+) */
        .desktop-grid {
          grid-template-columns: repeat(${columns.desktop || 3}, 1fr);
          gap: ${gap.desktop || 'var(--spacing-xl)'};
        }

        /* Content prioritization */
        .prioritize-content.mobile-grid .priority-tertiary {
          display: none;
        }

        .prioritize-content.tablet-grid .priority-tertiary {
          grid-column: span ${Math.min(columns.tablet || 2, 2)};
          opacity: 0.8;
        }

        /* Auto-fit for dynamic content */
        .responsive-grid.auto-fit.mobile-grid {
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        }

        .responsive-grid.auto-fit.tablet-grid {
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        }

        .responsive-grid.auto-fit.desktop-grid {
          grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
        }

        /* Responsive item sizing */
        .responsive-grid > * {
          min-width: 0; /* Prevent grid blowout */
          width: 100%;
        }

        /* Touch-friendly spacing */
        @media (hover: none) and (pointer: coarse) {
          .mobile-grid {
            gap: calc(${gap.mobile || 'var(--spacing-md)'} + var(--spacing-xs));
          }
        }

        /* Landscape orientation adjustments */
        @media (max-width: 767px) and (orientation: landscape) {
          .mobile-grid {
            grid-template-columns: repeat(${Math.min((columns.mobile || 1) + 1, 3)}, 1fr);
            gap: var(--spacing-sm);
          }
        }

        /* Print styles */
        @media print {
          .responsive-grid {
            display: block;
          }
          
          .responsive-grid > * {
            break-inside: avoid;
            margin-bottom: var(--spacing-lg);
          }
        }
      `}</style>
    </div>
  );
};

interface ResponsiveStackProps {
  children: ReactNode;
  className?: string;
  spacing?: {
    mobile?: string;
    tablet?: string;
    desktop?: string;
  };
  direction?: {
    mobile?: 'column' | 'row';
    tablet?: 'column' | 'row';
    desktop?: 'column' | 'row';
  };
  align?: {
    mobile?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
    tablet?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
    desktop?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  };
}

export const ResponsiveStack: React.FC<ResponsiveStackProps> = ({
  children,
  className = '',
  spacing = { mobile: 'var(--spacing-md)', tablet: 'var(--spacing-lg)', desktop: 'var(--spacing-xl)' },
  direction = { mobile: 'column', tablet: 'column', desktop: 'column' },
  align = { mobile: 'stretch', tablet: 'stretch', desktop: 'stretch' },
}) => {
  const screenSize = useScreenSize();

  const stackClasses = [
    'responsive-stack',
    className,
    screenSize.isMobile ? 'mobile-stack' : '',
    screenSize.isTablet ? 'tablet-stack' : '',
    screenSize.isDesktop ? 'desktop-stack' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={stackClasses}>
      {children}
      
      <style>{`
        .responsive-stack {
          display: flex;
          width: 100%;
          box-sizing: border-box;
        }

        /* Mobile stack */
        .mobile-stack {
          flex-direction: ${direction.mobile || 'column'};
          align-items: ${align.mobile || 'stretch'};
          gap: ${spacing.mobile || 'var(--spacing-md)'};
        }

        /* Tablet stack */
        .tablet-stack {
          flex-direction: ${direction.tablet || 'column'};
          align-items: ${align.tablet || 'stretch'};
          gap: ${spacing.tablet || 'var(--spacing-lg)'};
        }

        /* Desktop stack */
        .desktop-stack {
          flex-direction: ${direction.desktop || 'column'};
          align-items: ${align.desktop || 'stretch'};
          gap: ${spacing.desktop || 'var(--spacing-xl)'};
        }

        /* Responsive item behavior */
        .responsive-stack > * {
          flex-shrink: 0;
          min-width: 0;
        }

        /* Touch-friendly spacing */
        @media (hover: none) and (pointer: coarse) {
          .mobile-stack {
            gap: calc(${spacing.mobile || 'var(--spacing-md)'} + var(--spacing-xs));
          }
        }

        /* Print styles */
        @media print {
          .responsive-stack {
            flex-direction: column;
            gap: var(--spacing-lg);
          }
        }
      `}</style>
    </div>
  );
};

export default ResponsiveLayout;