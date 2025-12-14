import express from 'express';
import { ExportController } from '../controllers/export';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// All export routes require authentication
router.use(authenticateToken);

/**
 * @route GET /api/export/options
 * @desc Get available export options and formats
 * @access Private
 */
router.get('/options', ExportController.getExportOptions);

/**
 * @route POST /api/export/data
 * @desc Export user data in specified format
 * @access Private
 * @body {
 *   format: 'json' | 'csv',
 *   includePersonalInfo: boolean,
 *   dateRange?: { startDate: string, endDate: string },
 *   dataTypes: ('mood' | 'screentime' | 'insights' | 'recommendations')[],
 *   encrypt: boolean
 * }
 */
router.post('/data', ExportController.exportData);

/**
 * @route POST /api/export/anonymized
 * @desc Export anonymized user data (removes personal identifiers)
 * @access Private
 * @body {
 *   format: 'json' | 'csv',
 *   dateRange?: { startDate: string, endDate: string },
 *   dataTypes: ('mood' | 'screentime' | 'insights' | 'recommendations')[],
 *   encrypt: boolean
 * }
 */
router.post('/anonymized', ExportController.exportAnonymized);

/**
 * @route POST /api/export/research
 * @desc Export heavily anonymized data for research purposes
 * @access Private
 */
router.post('/research', ExportController.exportForResearch);

export default router;