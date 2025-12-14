import { Request, Response } from 'express';
import { BackupService, BackupError } from '../services/BackupService';
import { AuthenticatedRequest } from '../models/types';

export class BackupController {
  /**
   * Create a backup for the authenticated user
   */
  static async createBackup(req: Request, res: Response): Promise<void> {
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

      const result = await BackupService.createUserBackup(userId);

      if (result.success) {
        res.status(201).json({
          success: true,
          message: 'Backup created successfully',
          backupId: result.backupId,
          timestamp: new Date().toISOString()
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.error || 'Failed to create backup'
        });
      }
    } catch (error) {
      console.error('Backup creation error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error during backup creation'
      });
    }
  }

  /**
   * List available backups for the authenticated user
   */
  static async listBackups(req: Request, res: Response): Promise<void> {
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

      const backups = await BackupService.listUserBackups(userId);

      res.json({
        success: true,
        backups,
        count: backups.length
      });
    } catch (error) {
      console.error('List backups error:', error);
      
      if (error instanceof BackupError) {
        res.status(error.statusCode).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to list backups'
        });
      }
    }
  }

  /**
   * Restore data from a backup
   */
  static async restoreBackup(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const userId = authReq.user?.userId;
      const { backupId } = req.params;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
        return;
      }

      if (!backupId) {
        res.status(400).json({
          success: false,
          error: 'Backup ID is required'
        });
        return;
      }

      // Construct backup file path
      const backupFilePath = `./backups/${backupId}.enc`;

      const result = await BackupService.restoreUserBackup(userId, backupFilePath);

      if (result.success) {
        res.json({
          success: true,
          message: 'Data restored successfully',
          restoredRecords: result.restoredRecords
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.error || 'Failed to restore backup'
        });
      }
    } catch (error) {
      console.error('Backup restore error:', error);
      
      if (error instanceof BackupError) {
        res.status(error.statusCode).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error during backup restore'
        });
      }
    }
  }

  /**
   * Clean up old backups (admin function)
   */
  static async cleanupBackups(req: Request, res: Response): Promise<void> {
    try {
      // This could be restricted to admin users in a real application
      const deletedCount = await BackupService.cleanupOldBackups();

      res.json({
        success: true,
        message: `Cleaned up ${deletedCount} old backup files`,
        deletedCount
      });
    } catch (error) {
      console.error('Backup cleanup error:', error);
      
      if (error instanceof BackupError) {
        res.status(error.statusCode).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to cleanup backups'
        });
      }
    }
  }
}