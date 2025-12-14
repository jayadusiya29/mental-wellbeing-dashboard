import { useState, useEffect } from 'react';
import { MoodTracker } from './components/MoodTracker';
import ScreenTimeTracker from './components/ScreenTimeTracker';
import DashboardOverview from './components/DashboardOverview';
import VisualizationDashboard from './components/VisualizationDashboard';
import InsightsPanel from './components/InsightsPanel';
import RecommendationsPanel from './components/RecommendationsPanel';
import TrendAnalysisPanel from './components/TrendAnalysisPanel';
import { DataExport } from './components/DataExport';
import { BackupManager } from './components/BackupManager';
import ThemeToggle from './components/ThemeToggle';
import ResponsiveNavigation from './components/ResponsiveNavigation';
import { ResponsiveContainer } from './components/ResponsiveContainer';
import { ThemeProvider } from './contexts/ThemeContext';
import './styles/themes.css';
import './App.css';

type ActiveView = 'dashboard' | 'visualizations' | 'mood' | 'screentime' | 'insights' | 'recommendations' | 'trends' | 'export' | 'backup';

function App() {
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Handle hash-based routing
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1); // Remove the '#'
      if (hash && isValidView(hash)) {
        handleViewChange(hash as ActiveView);
      }
    };

    // Set initial view from hash
    handleHashChange();

    // Listen for hash changes
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const isValidView = (view: string): view is ActiveView => {
    return ['dashboard', 'visualizations', 'mood', 'screentime', 'insights', 'recommendations', 'trends', 'export', 'backup'].includes(view);
  };

  // Handle view transitions with loading states
  const handleViewChange = async (view: ActiveView) => {
    if (view === activeView) return;
    
    try {
      setLoading(true);
      setError(null);
      
      // Update URL hash
      window.location.hash = view;
      
      // Simulate brief loading for view transition
      await new Promise(resolve => setTimeout(resolve, 100));
      
      setActiveView(view);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load view');
    } finally {
      setLoading(false);
    }
  };

  const renderActiveView = () => {
    if (loading) {
      return (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h3>Error Loading View</h3>
          <p>{error}</p>
          <button 
            onClick={() => setError(null)}
            className="retry-button"
          >
            Try Again
          </button>
        </div>
      );
    }

    switch (activeView) {
      case 'dashboard':
        return <DashboardOverview />;
      case 'visualizations':
        return <VisualizationDashboard />;
      case 'mood':
        return <MoodTracker />;
      case 'screentime':
        return <ScreenTimeTracker />;
      case 'insights':
        return <InsightsPanel className="main-panel" autoRefresh={true} />;
      case 'recommendations':
        return <RecommendationsPanel className="main-panel" showGenerateButton={true} />;
      case 'trends':
        return <TrendAnalysisPanel className="main-panel" />;
      case 'export':
        return <DataExport />;
      case 'backup':
        return <BackupManager />;
      default:
        return <DashboardOverview />;
    }
  };

  const navigationItems = [
    {
      id: 'dashboard',
      label: 'Overview',
      icon: '🏠',
      onClick: () => handleViewChange('dashboard'),
      active: activeView === 'dashboard',
      priority: 'primary' as const,
    },
    {
      id: 'mood',
      label: 'Mood Tracker',
      icon: '😊',
      onClick: () => handleViewChange('mood'),
      active: activeView === 'mood',
      priority: 'primary' as const,
    },
    {
      id: 'screentime',
      label: 'Screen Time',
      icon: '📱',
      onClick: () => handleViewChange('screentime'),
      active: activeView === 'screentime',
      priority: 'primary' as const,
    },
    {
      id: 'visualizations',
      label: 'Charts',
      icon: '📊',
      onClick: () => handleViewChange('visualizations'),
      active: activeView === 'visualizations',
      priority: 'primary' as const,
    },
    {
      id: 'insights',
      label: 'Insights',
      icon: '💡',
      onClick: () => handleViewChange('insights'),
      active: activeView === 'insights',
      priority: 'secondary' as const,
    },
    {
      id: 'recommendations',
      label: 'Recommendations',
      icon: '🎯',
      onClick: () => handleViewChange('recommendations'),
      active: activeView === 'recommendations',
      priority: 'secondary' as const,
    },
    {
      id: 'trends',
      label: 'Trends',
      icon: '📈',
      onClick: () => handleViewChange('trends'),
      active: activeView === 'trends',
      priority: 'secondary' as const,
    },
    {
      id: 'export',
      label: 'Export',
      icon: '📤',
      onClick: () => handleViewChange('export'),
      active: activeView === 'export',
      priority: 'tertiary' as const,
    },
    {
      id: 'backup',
      label: 'Backup',
      icon: '💾',
      onClick: () => handleViewChange('backup'),
      active: activeView === 'backup',
      priority: 'tertiary' as const,
    },
  ];

  return (
    <ThemeProvider>
      <div className="App">
        <header className="app-header">
          <ResponsiveContainer className="header-container">
            <div className="header-content">
              <div className="app-branding">
                <h1 className="app-title">Mental Wellbeing Dashboard</h1>
                <p className="app-subtitle">Track your wellness journey</p>
              </div>
              
              <div className="header-actions">
                <ThemeToggle />
              </div>
            </div>
            
            <div className="app-navigation">
              <ResponsiveNavigation
                items={navigationItems}
                variant="tabs"
                showLabels={{
                  mobile: true,
                  tablet: true,
                  desktop: true,
                }}
                maxVisibleItems={{
                  mobile: 3,
                  tablet: 5,
                  desktop: 10,
                }}
              />
            </div>
          </ResponsiveContainer>
        </header>
        
        <main className="app-main">
          <ResponsiveContainer className="main-container">
            {renderActiveView()}
          </ResponsiveContainer>
        </main>
      </div>
    </ThemeProvider>
  );
}

export default App;
