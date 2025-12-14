import { Router } from 'express';
import { ScreenTimeController } from '../controllers/screentime';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// All screen time routes require authentication
router.use(authenticateToken);

// Create new screen time entry
router.post('/', ScreenTimeController.create);

// Get all screen time entries for user
router.get('/', ScreenTimeController.getUserEntries);

// Get screen time statistics
router.get('/stats', ScreenTimeController.getStats);

// Get platform breakdown statistics
router.get('/platform-breakdown', ScreenTimeController.getPlatformBreakdown);

// Get screen time entry by ID
router.get('/:id', ScreenTimeController.getById);

// Get screen time entry by date
router.get('/date/:date', ScreenTimeController.getByDate);

// Update screen time entry
router.put('/:id', ScreenTimeController.update);

// Delete screen time entry
router.delete('/:id', ScreenTimeController.delete);

export default router;