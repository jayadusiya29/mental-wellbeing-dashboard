import React, { useState, useEffect, useRef, ReactNode } from 'react';

interface ResponsiveChartProps {
  children: ReactNode;
  minHeight?: number;
  maxHeight?: number;
  aspectRatio?: number;
  className?: string;
}

export const ResponsiveChart: React.FC<ResponsiveChartProps> = ({
  children,
  minHeight = 200,
  maxHeight = 600,
  aspectRatio = 16 / 9,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.offsetWidth;
        let calculatedHeight = containerWidth / aspectRatio;
        
        // Apply min/max height constraints
        calculatedHeight = Math.max(minHeight, Math.min(maxHeight, calculatedHeight));
        
        // Adjust for mobile screens
        if (window.innerWidth <= 480) {
          calculatedHeight = Math.max(200, Math.min(300, calculatedHeight));
        } else if (window.innerWidth <= 767) {
          calculatedHeight = Math.max(250, Math.min(400, calculatedHeight));
        }
        
        setDimensions({
          width: containerWidth,
          height: calculatedHeight,
        });
      }
    };

    // Initial calculation
    updateDimensions();

    // Add resize listener
    const resizeObserver = new ResizeObserver(updateDimensions);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    // Fallback for older browsers
    window.addEventListener('resize', updateDimensions);
    window.addEventListener('orientationchange', updateDimensions);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateDimensions);
      window.removeEventListener('orientationchange', updateDimensions);
    };
  }, [aspectRatio, minHeight, maxHeight]);

  return (
    <div 
      ref={containerRef} 
      className={`responsive-chart-container ${className}`}
      style={{
        width: '100%',
        height: dimensions.height || minHeight,
        minHeight,
        maxHeight,
      }}
    >
      <div 
        className="responsive-chart-content"
        style={{
          width: '100%',
          height: '100%',
        }}
      >
        {React.cloneElement(children as React.ReactElement, {
          width: dimensions.width,
          height: dimensions.height || minHeight,
        })}
      </div>
      
      <style>{`
        .responsive-chart-container {
          position: relative;
          background: var(--card-bg);
          border-radius: 8px;
          border: 1px solid var(--card-border);
          box-shadow: var(--shadow-sm);
          overflow: hidden;
        }

        .responsive-chart-content {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* Mobile optimizations */
        @media (max-width: 767px) {
          .responsive-chart-container {
            border-radius: 6px;
            margin: var(--spacing-sm) 0;
          }
        }

        /* Touch-friendly chart interactions */
        @media (hover: none) and (pointer: coarse) {
          .responsive-chart-container {
            /* Ensure charts are touch-scrollable if needed */
            -webkit-overflow-scrolling: touch;
          }
        }

        /* High DPI display optimizations */
        @media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi) {
          .responsive-chart-container canvas,
          .responsive-chart-container svg {
            /* Ensure crisp rendering on high DPI displays */
            image-rendering: -webkit-optimize-contrast;
            image-rendering: crisp-edges;
          }
        }

        /* Print styles */
        @media print {
          .responsive-chart-container {
            break-inside: avoid;
            box-shadow: none;
            border: 1px solid #000;
          }
        }
      `}</style>
    </div>
  );
};

export default ResponsiveChart;