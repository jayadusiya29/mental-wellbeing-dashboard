import { Request, Response } from 'express';
import { DataExportService, DataExportError, ExportOptions } from '../services/DataExportService';
import { AuthenticatedRequest } from '../models/types';

export class ExportController {
  /**
   * Export user data in specified format
   */
  static async exportData(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const userId = authReq.user?.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
        return;
      }

      // Parse export options from request body
      const options: ExportOptions = {
        format: req.body.format || 'json',
        includePersonalInfo: req.body.includePersonalInfo !== false, // Default to true
        dateRange: req.body.dateRange,
        dataTypes: req.body.dataTypes || ['mood', 'screentime', 'insights', 'recommendations'],
        encrypt: req.body.encrypt !== false // Default to true for security
      };

      const result = await DataExportService.exportUserData(userId, options);

      if (result.success) {
        // Set appropriate headers for file download
        const filename = `mental-wellbeing-data-${result.exportId}.${options.format === 'json' ? 'json' : 'csv'}${options.encrypt ? '.enc' : ''}`;
        
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Type', options.encrypt ? 'application/octet-stream' : 
          (options.format === 'json' ? 'application/json' : 'text/csv'));

        res.json({
          success: true,
          exportId: result.exportId,
          data: result.data,
          metadata: result.metadata,
          filename
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.error || 'Failed to export data'
        });
      }
    } catch (error) {
      console.error('Data export error:', error);
      
      if (error instanceof DataExportError) {
        res.status(error.statusCode).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error during data export'
        });
      }
    }
  }

  /**
   * Export anonymized data (removes personal identifiers)
   */
  static async exportAnonymized(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const userId = authReq.user?.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
        return;
      }

      const options = {
        format: req.body.format || 'json',
        dateRange: req.body.dateRange,
        dataTypes: req.body.dataTypes || ['mood', 'screentime', 'insights', 'recommendations'],
        encrypt: req.body.encrypt !== false
      };

      const result = await DataExportService.exportAnonymizedData(userId, options);

      if (result.success) {
        const filename = `anonymized-data-${result.exportId}.${options.format === 'json' ? 'json' : 'csv'}${options.encrypt ? '.enc' : ''}`;
        
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Type', options.encrypt ? 'application/octet-stream' : 
          (options.format === 'json' ? 'application/json' : 'text/csv'));

        res.json({
          success: true,
          exportId: result.exportId,
          data: result.data,
          metadata: result.metadata,
          filename
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.error || 'Failed to export anonymized data'
        });
      }
    } catch (error) {
      console.error('Anonymized export error:', error);
      
      if (error instanceof DataExportError) {
        res.status(error.statusCode).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error during anonymized export'
        });
      }
    }
  }

  /**
   * Export data for research purposes (heavily anonymized)
   */
  static async exportForResearch(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const userId = authReq.user?.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
        return;
      }

      const result = await DataExportService.exportForResearch(userId);

      if (result.success) {
        const filename = `research-data-${result.exportId}.json.enc`;
        
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Type', 'application/octet-stream');

        res.json({
          success: true,
          exportId: result.exportId,
          data: result.data,
          metadata: result.metadata,
          filename,
          notice: 'This data has been anonymized and contains statistical noise for privacy protection'
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.error || 'Failed to export research data'
        });
      }
    } catch (error) {
      console.error('Research export error:', error);
      
      if (error instanceof DataExportError) {
        res.status(error.statusCode).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error during research export'
        });
      }
    }
  }

  /**
   * Get export options and formats
   */
  static async getExportOptions(req: Request, res: Response): Promise<void> {
    try {
      res.json({
        success: true,
        options: {
          formats: ['json', 'csv'],
          dataTypes: ['mood', 'screentime', 'insights', 'recommendations'],
          features: {
            encryption: true,
            anonymization: true,
            dateRangeFiltering: true,
            personalInfoControl: true
          }
        }
      });
    } catch (error) {
      console.error('Get export options error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get export options'
      });
    }
  }
}