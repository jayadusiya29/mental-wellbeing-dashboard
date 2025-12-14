import { useTheme } from '../contexts/ThemeContext';

export const useMoodColors = () => {
  const { theme } = useTheme();

  const getMoodColor = (score: number): string => {
    // Use CSS custom properties that are theme-aware
    if (score <= 3) return 'var(--mood-bad)';
    if (score <= 5) return 'var(--mood-poor)';
    if (score <= 7) return 'var(--mood-neutral)';
    if (score <= 8) return 'var(--mood-good)';
    return 'var(--mood-excellent)';
  };

  const getMoodColorHex = (score: number): string => {
    // For cases where we need actual hex values (like for charts)
    if (theme === 'dark') {
      if (score <= 3) return '#f87171'; // red
      if (score <= 5) return '#fb923c'; // orange
      if (score <= 7) return '#fbbf24'; // yellow
      if (score <= 8) return '#4ade80'; // green
      return '#34d399'; // excellent green
    } else {
      if (score <= 3) return '#ef4444'; // red
      if (score <= 5) return '#f97316'; // orange
      if (score <= 7) return '#eab308'; // yellow
      if (score <= 8) return '#22c55e'; // green
      return '#10b981'; // excellent green
    }
  };

  const getMoodLabel = (score: number): string => {
    if (score <= 2) return 'Terrible';
    if (score <= 3) return 'Bad';
    if (score <= 4) return 'Poor';
    if (score <= 5) return 'Okay';
    if (score <= 6) return 'Fair';
    if (score <= 7) return 'Good';
    if (score <= 8) return 'Very Good';
    if (score <= 9) return 'Great';
    return 'Excellent';
  };

  const getWellnessLevel = (score: number): { level: string; color: string } => {
    if (score <= 3) return { level: 'Poor', color: getMoodColor(score) };
    if (score <= 5) return { level: 'Fair', color: getMoodColor(score) };
    if (score <= 7) return { level: 'Good', color: getMoodColor(score) };
    if (score <= 8) return { level: 'Very Good', color: getMoodColor(score) };
    return { level: 'Excellent', color: getMoodColor(score) };
  };

  return {
    getMoodColor,
    getMoodColorHex,
    getMoodLabel,
    getWellnessLevel,
  };
};