import React, { useState, useEffect, ReactNode } from 'react';

interface ResponsiveContainerProps {
  children: ReactNode;
  className?: string;
  prioritizeContent?: boolean;
}

interface ScreenSize {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isLandscape: boolean;
  isTouch: boolean;
}

export const useScreenSize = (): ScreenSize => {
  const [screenSize, setScreenSize] = useState<ScreenSize>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    isLandscape: false,
    isTouch: false,
  });

  useEffect(() => {
    const updateScreenSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isMobile = width <= 767;
      const isTablet = width >= 768 && width <= 1023;
      const isDesktop = width >= 1024;
      const isLandscape = width > height;
      const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

      setScreenSize({
        width,
        height,
        isMobile,
        isTablet,
        isDesktop,
        isLandscape,
        isTouch,
      });
    };

    // Initial check
    updateScreenSize();

    // Add event listeners
    window.addEventListener('resize', updateScreenSize);
    window.addEventListener('orientationchange', updateScreenSize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', updateScreenSize);
      window.removeEventListener('orientationchange', updateScreenSize);
    };
  }, []);

  return screenSize;
};

export const ResponsiveContainer: React.FC<ResponsiveContainerProps> = ({
  children,
  className = '',
  prioritizeContent = false,
}) => {
  const screenSize = useScreenSize();

  const containerClasses = [
    'responsive-container',
    className,
    screenSize.isMobile ? 'mobile' : '',
    screenSize.isTablet ? 'tablet' : '',
    screenSize.isDesktop ? 'desktop' : '',
    screenSize.isLandscape ? 'landscape' : 'portrait',
    screenSize.isTouch ? 'touch' : 'no-touch',
    prioritizeContent ? 'prioritize-content' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={containerClasses} data-screen-width={screenSize.width}>
      {children}
      
      <style>{`
        .responsive-container {
          width: 100%;
          max-width: 100%;
          margin: 0 auto;
          padding: var(--spacing-lg);
          box-sizing: border-box;
        }

        /* Desktop styles */
        .responsive-container.desktop {
          max-width: var(--container-xl);
          padding: var(--spacing-2xl);
        }

        /* Tablet styles */
        .responsive-container.tablet {
          max-width: var(--container-lg);
          padding: var(--spacing-xl);
        }

        /* Mobile styles */
        .responsive-container.mobile {
          max-width: 100%;
          padding: var(--spacing-md);
        }

        /* Touch-friendly adjustments */
        .responsive-container.touch {
          /* Increase spacing for touch targets */
        }

        .responsive-container.touch button,
        .responsive-container.touch input,
        .responsive-container.touch select,
        .responsive-container.touch textarea {
          min-height: 48px;
        }

        /* Landscape orientation adjustments */
        .responsive-container.mobile.landscape {
          padding: var(--spacing-sm) var(--spacing-md);
        }

        /* Content prioritization for small screens */
        .responsive-container.prioritize-content.mobile .secondary-content {
          display: none;
        }

        .responsive-container.prioritize-content.mobile .tertiary-content {
          display: none;
        }

        .responsive-container.prioritize-content.tablet .tertiary-content {
          display: none;
        }

        /* Responsive grid utilities within container */
        .responsive-container .responsive-grid {
          display: grid;
          gap: var(--spacing-lg);
        }

        .responsive-container.desktop .responsive-grid {
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        }

        .responsive-container.tablet .responsive-grid {
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        }

        .responsive-container.mobile .responsive-grid {
          grid-template-columns: 1fr;
          gap: var(--spacing-md);
        }

        /* Responsive text scaling */
        .responsive-container.mobile {
          font-size: 0.9rem;
        }

        .responsive-container.mobile h1 {
          font-size: var(--font-size-xl);
        }

        .responsive-container.mobile h2 {
          font-size: var(--font-size-lg);
        }

        .responsive-container.mobile h3 {
          font-size: var(--font-size-base);
        }

        /* Responsive spacing */
        .responsive-container.mobile .spacing-responsive {
          margin: var(--spacing-sm) 0;
        }

        .responsive-container.tablet .spacing-responsive {
          margin: var(--spacing-md) 0;
        }

        .responsive-container.desktop .spacing-responsive {
          margin: var(--spacing-lg) 0;
        }

        /* Hide/show content based on screen size */
        .responsive-container.mobile .desktop-only {
          display: none !important;
        }

        .responsive-container.tablet .desktop-only {
          display: none !important;
        }

        .responsive-container.desktop .mobile-only {
          display: none !important;
        }

        .responsive-container.desktop .tablet-only {
          display: none !important;
        }

        .responsive-container.mobile .tablet-only {
          display: none !important;
        }

        /* Responsive image handling */
        .responsive-container img {
          max-width: 100%;
          height: auto;
        }

        /* Responsive table handling */
        .responsive-container.mobile .responsive-table {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }

        .responsive-container.mobile .responsive-table table {
          min-width: 600px;
        }
      `}</style>
    </div>
  );
};

export default ResponsiveContainer;