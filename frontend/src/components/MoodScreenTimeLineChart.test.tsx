import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import MoodScreenTimeLineChart from './MoodScreenTimeLineChart';
import { ChartDataPoint } from '../types';

describe('MoodScreenTimeLineChart', () => {
  const mockData: ChartDataPoint[] = [
    {
      date: '2024-01-01',
      moodScore: 8,
      screenTime: 120,
    },
    {
      date: '2024-01-02',
      moodScore: 6,
      screenTime: 180,
    },
    {
      date: '2024-01-03',
      moodScore: 4,
      screenTime: 240,
    },
  ];

  it('should render chart title and description', () => {
    render(<MoodScreenTimeLineChart data={mockData} />);
    
    expect(screen.getByText('Mood vs Screen Time Correlation')).toBeInTheDocument();
    expect(screen.getByText('Track how your daily mood correlates with social media usage over time')).toBeInTheDocument();
  });

  it('should show loading state', () => {
    render(<MoodScreenTimeLineChart data={[]} loading={true} />);
    
    expect(screen.getByText('Loading chart data...')).toBeInTheDocument();
  });

  it('should show error state', () => {
    const errorMessage = 'Failed to load data';
    render(<MoodScreenTimeLineChart data={[]} error={errorMessage} />);
    
    expect(screen.getByText(`Error loading chart: ${errorMessage}`)).toBeInTheDocument();
  });

  it('should show empty state when no data', () => {
    render(<MoodScreenTimeLineChart data={[]} />);
    
    expect(screen.getByText('No data available for the selected time period')).toBeInTheDocument();
  });

  it('should render chart with data', () => {
    render(<MoodScreenTimeLineChart data={mockData} />);
    
    // Check that the chart container is rendered
    expect(screen.getByText('Mood vs Screen Time Correlation')).toBeInTheDocument();
    
    // The Recharts component should be rendered (we can't easily test the SVG content in unit tests)
    const chartContainer = screen.getByText('Mood vs Screen Time Correlation').closest('.chart-container');
    expect(chartContainer).toBeInTheDocument();
  });
});