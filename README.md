# Mental Wellbeing Dashboard

A comprehensive analytics platform that helps individuals understand the relationship between their daily mental health and social media usage patterns.

## Project Structure

```
mental-wellbeing-dashboard/
├── frontend/          # React TypeScript application
├── backend/           # Express.js TypeScript API
├── .kiro/            # Kiro spec documents
└── package.json      # Root package.json for scripts
```

## Prerequisites

- Node.js (v18 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

## Quick Start

1. **Clone and install dependencies:**
   ```bash
   npm install
   cd frontend && npm install
   cd ../backend && npm install
   ```

2. **Set up the database:**
   - Create a MySQL database named `mental_wellbeing_dashboard`
   - Copy `backend/.env.example` to `backend/.env`
   - Update database credentials in `backend/.env`

3. **Start development servers:**
   ```bash
   npm run dev
   ```

   This will start:
   - Frontend on http://localhost:3000
   - Backend API on http://localhost:3001

## Development Scripts

### Root Level
- `npm run dev` - Start both frontend and backend
- `npm run build` - Build both applications
- `npm test` - Run all tests

### Frontend (React + TypeScript + Vite)
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run test` - Run tests with Vitest
- `npm run test:watch` - Run tests in watch mode

### Backend (Express + TypeScript)
- `npm run dev` - Start development server with nodemon
- `npm run build` - Compile TypeScript
- `npm run start` - Start production server
- `npm run test` - Run Jest tests

## Technology Stack

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Recharts** - Data visualization
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Vitest** - Testing framework

### Backend
- **Express.js** - Web framework
- **TypeScript** - Type safety
- **MySQL2** - Database driver
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Helmet** - Security middleware
- **CORS** - Cross-origin resource sharing
- **Jest** - Testing framework

### Testing
- **Vitest** - Frontend testing
- **Jest** - Backend testing
- **React Testing Library** - Component testing
- **Fast-check** - Property-based testing

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile

### Data Management
- `GET /api/mood` - Get mood entries
- `POST /api/mood` - Create mood entry
- `PUT /api/mood/:id` - Update mood entry
- `DELETE /api/mood/:id` - Delete mood entry

### Analytics
- `GET /api/analytics/correlation` - Mood-usage correlation
- `GET /api/analytics/trends` - Trend analysis
- `GET /api/analytics/insights` - Behavioral insights
- `GET /api/analytics/recommendations` - Recommendations

## Database Schema

The application uses MySQL with the following main tables:
- `users` - User accounts and preferences
- `mood_entries` - Daily mood scores (1-10 scale)
- `screentime_entries` - Daily social media usage
- `insights` - Generated behavioral insights
- `recommendations` - Personalized recommendations

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure:

```env
# Server
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mental_wellbeing_dashboard
DB_USER=root
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d

# Security
BCRYPT_ROUNDS=12
```

## Features

- **Mood Tracking** - Daily mood score entry (1-10 scale)
- **Screen Time Monitoring** - Social media usage tracking
- **Data Visualization** - Interactive charts and graphs
- **Correlation Analysis** - Statistical relationship analysis
- **Behavioral Insights** - AI-generated observations
- **Personalized Recommendations** - Actionable suggestions
- **Trend Predictions** - Future mood forecasting
- **Responsive Design** - Mobile and desktop support
- **Dark/Light Themes** - Accessibility features
- **Secure Authentication** - JWT-based auth system

## Contributing

1. Follow the task list in `.kiro/specs/mental-wellbeing-dashboard/tasks.md`
2. Write tests for new features
3. Ensure all tests pass before submitting
4. Follow TypeScript best practices
5. Use meaningful commit messages

## License

MIT License