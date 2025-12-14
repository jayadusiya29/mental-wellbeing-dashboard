import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
  generateInsights,
  getInsights,
  getCorrelationAnalysis,
  getInsightStats,
  cleanupInsights
} from '../controllers/insights';

const router = Router();

// All insight routes require authentication
router.use(authenticateToken);

// Generate new insights based on user data
router.post('/generate', generateInsights);

// Get existing insights
router.get('/', getInsights);

// Get correlation analysis
router.get('/correlation', getCorrelationAnalysis);

// Get insight statistics
router.get('/stats', getInsightStats);

// Clean up old insights
router.delete('/cleanup', cleanupInsights);

export default router;