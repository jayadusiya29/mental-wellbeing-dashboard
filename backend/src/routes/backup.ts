import express from 'express';
import { BackupController } from '../controllers/backup';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// All backup routes require authentication
router.use(authenticateToken);

/**
 * @route POST /api/backup
 * @desc Create a backup for the authenticated user
 * @access Private
 */
router.post('/', BackupController.createBackup);

/**
 * @route GET /api/backup
 * @desc List available backups for the authenticated user
 * @access Private
 */
router.get('/', BackupController.listBackups);

/**
 * @route POST /api/backup/:backupId/restore
 * @desc Restore data from a specific backup
 * @access Private
 */
router.post('/:backupId/restore', BackupController.restoreBackup);

/**
 * @route DELETE /api/backup/cleanup
 * @desc Clean up old backup files (admin function)
 * @access Private
 */
router.delete('/cleanup', BackupController.cleanupBackups);

export default router;