# Mental Well-being Dashboard Design Document

## Overview

The Mental Well-being Dashboard is a full-stack web application that provides users with comprehensive analytics and insights about the relationship between their mental health and social media usage patterns. The system consists of a React-based frontend with interactive visualizations, a Node.js/Express backend API, and a MySQL database for persistent data storage.

The application follows a modern three-tier architecture with clear separation of concerns: presentation layer (React components), business logic layer (Express API), and data persistence layer (MySQL database). The system emphasizes user experience through responsive design, accessibility features, and real-time data visualization.

## Architecture

### System Architecture

The application follows a client-server architecture with the following components:

**Frontend (React Application)**
- Single Page Application (SPA) built with React 18
- State management using React Context API and hooks
- Responsive UI components with CSS-in-JS styling
- Chart visualizations using Recharts library
- Progressive Web App (PWA) capabilities for mobile access

**Backend (Node.js/Express API)**
- RESTful API server built with Express.js
- JWT-based authentication and session management
- Input validation and sanitization middleware
- CORS configuration for secure cross-origin requests
- Rate limiting and security headers

**Database (MySQL)**
- Relational database for structured data storage
- Optimized schema with proper indexing
- Data integrity constraints and foreign key relationships
- Automated backup and recovery procedures

**External Integrations**
- Optional integration with device screen time APIs
- Email notification service for insights delivery
- Analytics tracking for usage patterns

### Deployment Architecture

- **Development**: Local development environment with hot reloading
- **Staging**: Containerized deployment using Docker
- **Production**: Cloud deployment with load balancing and auto-scaling

## Components and Interfaces

### Frontend Components

**Layout Components**
- `App`: Root application component with routing and theme context
- `Sidebar`: Navigation component with menu items and user profile
- `Header`: Top navigation bar with theme toggle and user actions
- `Layout`: Main layout wrapper with responsive grid system

**Dashboard Components**
- `DashboardOverview`: Main dashboard page with key metrics and charts
- `MoodHealthCard`: Today's wellness indicator with visual status
- `LineChart`: Mood vs screen time correlation visualization
- `HeatmapChart`: Weekly mood and usage pattern heatmap
- `ScatterPlot`: Correlation analysis scatter plot visualization
- `InsightsPanel`: Personalized behavioral insights and observations
- `RecommendationsPanel`: Actionable suggestions for behavior improvement

**Data Input Components**
- `MoodInputForm`: Daily mood score entry with validation
- `ScreenTimeForm`: Social media usage time input interface
- `DatePicker`: Calendar component for historical data entry
- `DataImport`: Bulk data import functionality

**Analysis Components**
- `TrendAnalysis`: Predictive modeling and correlation statistics
- `PatternDetection`: Automated pattern recognition and alerts
- `DataExport`: User data export and backup functionality

### API Interfaces

**Authentication Endpoints**
```
POST /api/auth/register - User registration
POST /api/auth/login - User authentication
POST /api/auth/logout - Session termination
GET /api/auth/profile - User profile retrieval
```

**Data Management Endpoints**
```
GET /api/mood - Retrieve mood entries
POST /api/mood - Create new mood entry
PUT /api/mood/:id - Update existing mood entry
DELETE /api/mood/:id - Delete mood entry

GET /api/screentime - Retrieve screen time data
POST /api/screentime - Create screen time entry
PUT /api/screentime/:id - Update screen time entry
DELETE /api/screentime/:id - Delete screen time entry
```

**Analytics Endpoints**
```
GET /api/analytics/correlation - Mood-usage correlation data
GET /api/analytics/trends - Trend analysis and predictions
GET /api/analytics/insights - Personalized behavioral insights
GET /api/analytics/recommendations - Generated recommendations
```

**Utility Endpoints**
```
GET /api/dashboard/summary - Dashboard overview data
GET /api/export/data - User data export
POST /api/import/data - Bulk data import
```

## Data Models

### User Model
```typescript
interface User {
  id: number;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  timezone: string;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

interface UserPreferences {
  theme: 'light' | 'dark';
  notifications: boolean;
  dataRetention: number; // days
  privacyLevel: 'public' | 'private';
}
```

### Mood Entry Model
```typescript
interface MoodEntry {
  id: number;
  userId: number;
  date: Date;
  moodScore: number; // 1-10 scale
  notes?: string;
  factors?: string[]; // contributing factors
  createdAt: Date;
  updatedAt: Date;
}
```

### Screen Time Model
```typescript
interface ScreenTimeEntry {
  id: number;
  userId: number;
  date: Date;
  totalMinutes: number;
  platformBreakdown: PlatformUsage[];
  createdAt: Date;
  updatedAt: Date;
}

interface PlatformUsage {
  platform: string;
  minutes: number;
  sessions: number;
}
```

### Analytics Models
```typescript
interface CorrelationData {
  userId: number;
  correlationCoefficient: number;
  confidence: number;
  dataPoints: number;
  timeRange: DateRange;
  significance: 'low' | 'medium' | 'high';
}

interface Insight {
  id: number;
  userId: number;
  type: 'pattern' | 'correlation' | 'trend';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  dataSupport: string;
  generatedAt: Date;
}

interface Recommendation {
  id: number;
  userId: number;
  category: 'usage_reduction' | 'timing' | 'behavior_change';
  title: string;
  description: string;
  targetMetric: string;
  expectedImpact: string;
  priority: number;
  generatedAt: Date;
}
```

### Database Schema
```sql
-- Users table
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  timezone VARCHAR(50) DEFAULT 'UTC',
  preferences JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Mood entries table
CREATE TABLE mood_entries (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  entry_date DATE NOT NULL,
  mood_score TINYINT NOT NULL CHECK (mood_score >= 1 AND mood_score <= 10),
  notes TEXT,
  factors JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_date (user_id, entry_date)
);

-- Screen time entries table
CREATE TABLE screentime_entries (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  entry_date DATE NOT NULL,
  total_minutes INT NOT NULL CHECK (total_minutes >= 0 AND total_minutes <= 1440),
  platform_breakdown JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_date (user_id, entry_date)
);

-- Insights table
CREATE TABLE insights (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  insight_type ENUM('pattern', 'correlation', 'trend') NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  severity ENUM('info', 'warning', 'critical') NOT NULL,
  data_support TEXT,
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Recommendations table
CREATE TABLE recommendations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  category ENUM('usage_reduction', 'timing', 'behavior_change') NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  target_metric VARCHAR(100),
  expected_impact TEXT,
  priority TINYINT DEFAULT 1,
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, several properties can be consolidated to eliminate redundancy:

- Data persistence properties (1.2, 2.3) can be combined into a single comprehensive data storage property
- Input validation properties (1.3, 2.2, 2.4) can be consolidated into a general input validation property
- Update functionality properties (1.4, 2.5) can be combined into a single data modification property
- Theme consistency properties (8.2, 8.4) can be merged into one comprehensive theme property
- Responsive design properties (9.1, 9.2, 9.4) can be consolidated into a single responsiveness property

### Core Properties

**Property 1: Data persistence round trip**
*For any* valid user data entry (mood score or screen time), storing the data and then retrieving it should return the same values with proper timestamps
**Validates: Requirements 1.2, 2.3**

**Property 2: Input validation consistency**
*For any* invalid input data (out-of-range mood scores, negative time values, excessive durations), the system should reject the input and provide appropriate error messages
**Validates: Requirements 1.3, 2.2, 2.4**

**Property 3: Data modification preservation**
*For any* existing data entry, updating it with valid new values should preserve the entry identity while changing only the specified fields
**Validates: Requirements 1.4, 2.5**

**Property 4: Color coding consistency**
*For any* mood value, the system should consistently apply the same color mapping (green for positive, orange for neutral, red for low) across all visualizations and themes
**Validates: Requirements 3.4, 8.2, 8.4**

**Property 5: Wellness calculation determinism**
*For any* combination of mood score and usage data, the wellness indicator calculation should produce consistent results when given the same inputs
**Validates: Requirements 4.2**

**Property 6: Visual indicator mapping**
*For any* wellness score value, the system should consistently apply appropriate visual indicators (colors, icons) that correspond to the wellness level
**Validates: Requirements 4.4**

**Property 7: Historical comparison accuracy**
*For any* current wellness score with available historical data, the comparison calculation should accurately reflect the relationship to recent averages
**Validates: Requirements 4.5**

**Property 8: Insight generation consistency**
*For any* dataset meeting minimum requirements, the insight engine should generate behavioral observations that are supported by the actual data patterns
**Validates: Requirements 5.1, 5.4**

**Property 9: Correlation detection accuracy**
*For any* dataset showing negative correlation between mood and usage, the system should correctly identify and report this pattern
**Validates: Requirements 5.2**

**Property 10: Threshold detection reliability**
*For any* usage data exceeding predefined limits, the system should consistently identify the threshold breach and highlight mood relationships
**Validates: Requirements 5.3**

**Property 11: Pattern prioritization logic**
*For any* set of multiple detected patterns, the system should rank them by statistical significance and display the most important correlations first
**Validates: Requirements 5.5**

**Property 12: Recommendation personalization**
*For any* user's individual data patterns, generated recommendations should be based on that specific user's data rather than generic templates
**Validates: Requirements 6.1, 6.4**

**Property 13: Recommendation targeting**
*For any* usage pattern exceeding optimal levels, the system should generate specific, measurable time reduction targets appropriate to that pattern
**Validates: Requirements 6.2**

**Property 14: Positive reinforcement consistency**
*For any* detected positive behavioral pattern, the system should generate encouraging feedback that reinforces the successful behavior
**Validates: Requirements 6.3**

**Property 15: Recommendation prioritization**
*For any* set of multiple applicable recommendations, the system should order them by potential impact on mood improvement
**Validates: Requirements 6.5**

**Property 16: Correlation calculation accuracy**
*For any* sufficient dataset, the statistical correlation analysis should produce mathematically correct correlation coefficients and confidence levels
**Validates: Requirements 7.1, 7.4**

**Property 17: Trend prediction consistency**
*For any* current usage pattern, the prediction algorithm should generate consistent future mood estimates when given the same input data
**Validates: Requirements 7.2, 7.3**

**Property 18: Accessibility compliance**
*For any* interface element in either theme, the contrast ratios should meet WCAG accessibility standards
**Validates: Requirements 8.3**

**Property 19: Theme preference persistence**
*For any* user theme selection, the system should maintain and apply that preference across all future sessions until changed
**Validates: Requirements 8.5**

**Property 20: Responsive layout adaptation**
*For any* viewport size change, all interface components should maintain functionality while adapting their layout appropriately
**Validates: Requirements 9.1, 9.2, 9.4**

**Property 21: Touch interface optimization**
*For any* navigation element on mobile devices, the controls should be appropriately sized and spaced for touch interaction
**Validates: Requirements 9.3**

**Property 22: Information prioritization**
*For any* limited screen space scenario, the system should display the most critical information prominently while providing access to secondary features
**Validates: Requirements 9.5**

**Property 23: Data encryption consistency**
*For any* sensitive user data being stored, the system should apply industry-standard encryption methods consistently
**Validates: Requirements 10.1**

**Property 24: Secure transmission guarantee**
*For any* client-server communication, the system should use HTTPS encryption for all data transmission
**Validates: Requirements 10.2**

**Property 25: Authentication integrity**
*For any* user session, the authentication and session management should properly verify user identity and maintain session security
**Validates: Requirements 10.3**

**Property 26: Backup integrity verification**
*For any* data backup operation, the system should maintain encrypted copies while ensuring data integrity through verification checks
**Validates: Requirements 10.4**

**Property 27: Secure export functionality**
*For any* user data export request, the system should provide secure download methods that protect user privacy
**Validates: Requirements 10.5**

## Error Handling

### Input Validation Errors
- **Invalid Mood Scores**: Reject values outside 1-10 range with clear error messages
- **Invalid Screen Time**: Reject negative values or durations exceeding 24 hours
- **Invalid Dates**: Prevent future date entries and handle date format errors
- **Missing Required Fields**: Provide specific feedback for incomplete form submissions

### Data Processing Errors
- **Insufficient Data**: Gracefully handle scenarios with minimal data points
- **Calculation Errors**: Implement fallback methods for statistical calculations
- **Correlation Failures**: Handle cases where correlation analysis cannot be performed
- **Prediction Limitations**: Communicate when predictions cannot be reliably generated

### System Errors
- **Database Connection**: Implement retry logic and offline data caching
- **API Failures**: Provide user-friendly error messages and retry mechanisms
- **Authentication Errors**: Clear session handling and re-authentication prompts
- **Network Issues**: Offline functionality and data synchronization

### User Experience Errors
- **Loading States**: Provide visual feedback during data processing
- **Empty States**: Meaningful messages when no data is available
- **Permission Errors**: Clear communication about required permissions
- **Browser Compatibility**: Graceful degradation for unsupported features

## Testing Strategy

### Dual Testing Approach

The testing strategy employs both unit testing and property-based testing to ensure comprehensive coverage:

**Unit Testing**
- Specific examples demonstrating correct behavior
- Integration points between components
- Edge cases and error conditions
- User interface interactions and state changes

**Property-Based Testing**
- Universal properties that should hold across all inputs
- Statistical correctness of calculations
- Data integrity and consistency
- Security and validation properties

### Property-Based Testing Implementation

**Framework Selection**: Fast-check for JavaScript/TypeScript property-based testing
- Minimum 100 iterations per property test to ensure statistical reliability
- Each property test tagged with explicit reference to design document property
- Tag format: `**Feature: mental-wellbeing-dashboard, Property {number}: {property_text}**`

**Test Categories**:
1. **Data Integrity Properties**: Round-trip testing for data persistence and retrieval
2. **Calculation Properties**: Mathematical correctness of correlations and predictions
3. **Validation Properties**: Input validation across all possible invalid inputs
4. **UI Consistency Properties**: Visual and behavioral consistency across different states
5. **Security Properties**: Encryption and authentication verification

**Generator Strategy**:
- Smart generators that constrain to realistic input spaces
- Mood score generators (1-10 integer values)
- Screen time generators (0-1440 minutes with realistic distributions)
- Date generators (past dates within reasonable ranges)
- User data generators with realistic patterns and correlations

### Unit Testing Implementation

**Framework Selection**: Jest with React Testing Library for frontend, Jest with Supertest for backend
- Component rendering and interaction testing
- API endpoint testing with mock data
- Database integration testing with test database
- Authentication and authorization flow testing

**Test Organization**:
- Co-located test files using `.test.ts` suffix
- Separate test utilities and fixtures
- Mock services for external dependencies
- Test data factories for consistent test setup

### Integration Testing

**End-to-End Testing**: Playwright for full user journey testing
- Complete user workflows from registration to insights generation
- Cross-browser compatibility testing
- Mobile responsiveness validation
- Performance and accessibility testing

**API Integration Testing**: 
- Database integration with test containers
- External service integration mocking
- Error handling and recovery testing
- Data migration and backup testing

### Performance Testing

**Load Testing**: Artillery.js for API performance testing
- Concurrent user simulation
- Database query optimization validation
- Memory usage and leak detection
- Response time benchmarking

**Frontend Performance**: Lighthouse and Web Vitals monitoring
- Bundle size optimization
- Rendering performance measurement
- Accessibility score validation
- Progressive Web App compliance testing