import { Router } from 'express';
import { MoodController } from '../controllers/mood';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// All mood routes require authentication
router.use(authenticateToken);

/**
 * @route   POST /api/mood
 * @desc    Create a new mood entry
 * @access  Private
 */
router.post('/', MoodController.create);

/**
 * @route   GET /api/mood
 * @desc    Get mood entries for the authenticated user
 * @query   page, limit, startDate, endDate
 * @access  Private
 */
router.get('/', MoodController.getUserEntries);

/**
 * @route   GET /api/mood/stats
 * @desc    Get mood statistics for the user
 * @query   days (optional, default 30)
 * @access  Private
 */
router.get('/stats', MoodController.getStats);

/**
 * @route   GET /api/mood/date/:date
 * @desc    Get mood entry for a specific date
 * @param   date - Date in YYYY-MM-DD format
 * @access  Private
 */
router.get('/date/:date', MoodController.getByDate);

/**
 * @route   GET /api/mood/:id
 * @desc    Get a specific mood entry by ID
 * @param   id - Mood entry ID
 * @access  Private
 */
router.get('/:id', MoodController.getById);

/**
 * @route   PUT /api/mood/:id
 * @desc    Update a mood entry
 * @param   id - Mood entry ID
 * @access  Private
 */
router.put('/:id', MoodController.update);

/**
 * @route   DELETE /api/mood/:id
 * @desc    Delete a mood entry
 * @param   id - Mood entry ID
 * @access  Private
 */
router.delete('/:id', MoodController.delete);

export default router;