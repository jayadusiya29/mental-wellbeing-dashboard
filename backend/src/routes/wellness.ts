import { Router } from 'express';
import { WellnessController } from '../controllers/wellness';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// All wellness routes require authentication
router.use(authenticateToken);

/**
 * @route   GET /api/wellness/score
 * @desc    Get wellness score for the authenticated user
 * @access  Private
 */
router.get('/score', WellnessController.getWellnessScore);

export default router;