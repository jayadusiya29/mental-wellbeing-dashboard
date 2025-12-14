import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
  getTrendAnalysis,
  getTrendSummary,
  getMoodPredictions,
  getCorrelationCoefficient
} from '../controllers/trends';

const router = Router();

// All trend routes require authentication
router.use(authenticateToken);

// Get comprehensive trend analysis
router.get('/analysis', getTrendAnalysis);

// Get trend summary for dashboard
router.get('/summary', getTrendSummary);

// Get mood predictions
router.get('/predictions', getMoodPredictions);

// Get correlation coefficient analysis
router.get('/correlation', getCorrelationCoefficient);

export default router;