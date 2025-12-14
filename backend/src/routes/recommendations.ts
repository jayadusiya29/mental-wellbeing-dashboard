import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
  generateRecommendations,
  getRecommendations,
  getTopRecommendations,
  updateRecommendationPriority,
  deleteRecommendation,
  getRecommendationStats,
  cleanupOldRecommendations
} from '../controllers/recommendations';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

/**
 * @route POST /api/recommendations/generate
 * @desc Generate new personalized recommendations for the authenticated user
 * @access Private
 * @query {number} days - Number of days of data to analyze (default: 30, min: 7, max: 365)
 */
router.post('/generate', generateRecommendations);

/**
 * @route GET /api/recommendations
 * @desc Get existing recommendations for the authenticated user
 * @access Private
 * @query {string} category - Filter by category (usage_reduction, timing, behavior_change)
 * @query {number} limit - Maximum number of recommendations to return (default: all, max: 100)
 */
router.get('/', getRecommendations);

/**
 * @route GET /api/recommendations/top
 * @desc Get top priority recommendations for the authenticated user
 * @access Private
 * @query {number} limit - Maximum number of recommendations to return (default: 5, max: 20)
 */
router.get('/top', getTopRecommendations);

/**
 * @route PUT /api/recommendations/:id/priority
 * @desc Update the priority of a specific recommendation
 * @access Private
 * @param {number} id - Recommendation ID
 * @body {number} priority - New priority value (1-10)
 */
router.put('/:id/priority', updateRecommendationPriority);

/**
 * @route DELETE /api/recommendations/:id
 * @desc Delete a specific recommendation
 * @access Private
 * @param {number} id - Recommendation ID
 */
router.delete('/:id', deleteRecommendation);

/**
 * @route GET /api/recommendations/stats
 * @desc Get recommendation statistics for the authenticated user
 * @access Private
 */
router.get('/stats', getRecommendationStats);

/**
 * @route DELETE /api/recommendations/cleanup
 * @desc Clean up old recommendations for the authenticated user
 * @access Private
 * @query {number} days - Delete recommendations older than this many days (default: 30, max: 365)
 */
router.delete('/cleanup', cleanupOldRecommendations);

export default router;