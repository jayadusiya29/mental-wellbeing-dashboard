import { Request, Response } from 'express';
import { ScreenTimeEntryModel } from '../models/ScreenTimeEntry';
import { ValidationUtils, ValidationError } from '../utils/validation';
import { CreateScreenTimeRequest, UpdateScreenTimeRequest, ApiResponse, AuthenticatedRequest } from '../models/types';

export class ScreenTimeController {
  /**
   * Create a new screen time entry
   */
  static async create(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const entryData: CreateScreenTimeRequest = req.body;

      // Validate input data
      ValidationUtils.validateScreenTimeEntry(entryData);

      // Create screen time entry
      const screenTimeEntry = await ScreenTimeEntryModel.create(authReq.user.userId, entryData);

      res.status(201).json({
        success: true,
        data: screenTimeEntry,
        message: 'Screen time entry created successfully'
      } as ApiResponse);

    } catch (error) {
      console.error('Create screen time entry error:', error);

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to create screen time entry'
        } as ApiResponse);
      }
    }
  }

  /**
   * Get screen time entries for the authenticated user
   */
  static async getUserEntries(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 30;
      const offset = (page - 1) * limit;

      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      let entries;
      if (startDate && endDate) {
        // Validate date range
        ValidationUtils.validateDate(startDate);
        ValidationUtils.validateDate(endDate);
        
        entries = await ScreenTimeEntryModel.findByUserInDateRange(
          authReq.user.userId, 
          startDate, 
          endDate
        );
      } else {
        entries = await ScreenTimeEntryModel.findByUser(authReq.user.userId, limit, offset);
      }

      res.json({
        success: true,
        data: entries
      } as ApiResponse);

    } catch (error) {
      console.error('Get screen time entries error:', error);

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get screen time entries'
        } as ApiResponse);
      }
    }
  }

  /**
   * Get a specific screen time entry by ID
   */
  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const entryId = parseInt(req.params.id);
      if (isNaN(entryId)) {
        res.status(400).json({
          success: false,
          error: 'Invalid entry ID'
        } as ApiResponse);
        return;
      }

      const entry = await ScreenTimeEntryModel.findById(entryId);

      // Check if the entry belongs to the authenticated user
      if (entry.userId !== authReq.user.userId) {
        res.status(403).json({
          success: false,
          error: 'Access denied'
        } as ApiResponse);
        return;
      }

      res.json({
        success: true,
        data: entry
      } as ApiResponse);

    } catch (error) {
      console.error('Get screen time entry error:', error);

      if (error instanceof Error && error.message === 'Screen time entry not found') {
        res.status(404).json({
          success: false,
          error: 'Screen time entry not found'
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get screen time entry'
        } as ApiResponse);
      }
    }
  }

  /**
   * Get screen time entry for a specific date
   */
  static async getByDate(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const date = req.params.date;
      if (!date) {
        res.status(400).json({
          success: false,
          error: 'Date is required'
        } as ApiResponse);
        return;
      }

      // Validate date format
      ValidationUtils.validateDate(date);

      const entry = await ScreenTimeEntryModel.findByUserAndDate(authReq.user.userId, date);

      res.json({
        success: true,
        data: entry
      } as ApiResponse);

    } catch (error) {
      console.error('Get screen time entry by date error:', error);

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else if (error instanceof Error && error.message === 'Screen time entry not found') {
        res.status(404).json({
          success: false,
          error: 'No screen time entry found for this date'
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get screen time entry'
        } as ApiResponse);
      }
    }
  }

  /**
   * Update a screen time entry
   */
  static async update(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const entryId = parseInt(req.params.id);
      if (isNaN(entryId)) {
        res.status(400).json({
          success: false,
          error: 'Invalid entry ID'
        } as ApiResponse);
        return;
      }

      const updateData: UpdateScreenTimeRequest = req.body;

      // Validate update data
      if (updateData.totalMinutes !== undefined) {
        ValidationUtils.validateScreenTime(updateData.totalMinutes);
      }

      if (updateData.platformBreakdown !== undefined) {
        // Create a temporary request object for validation
        const tempRequest: CreateScreenTimeRequest = {
          date: '2024-01-01', // Dummy date for validation
          totalMinutes: updateData.totalMinutes || 0,
          platformBreakdown: updateData.platformBreakdown
        };
        
        // Validate platform breakdown if provided
        if (updateData.platformBreakdown && updateData.platformBreakdown.length > 0) {
          let totalBreakdownMinutes = 0;
          
          for (const platform of updateData.platformBreakdown) {
            if (!platform.platform || platform.platform.trim().length === 0) {
              res.status(400).json({
                success: false,
                error: 'Platform name is required'
              } as ApiResponse);
              return;
            }
            
            if (platform.minutes < 0) {
              res.status(400).json({
                success: false,
                error: 'Platform minutes cannot be negative'
              } as ApiResponse);
              return;
            }
            
            if (platform.sessions < 0) {
              res.status(400).json({
                success: false,
                error: 'Platform sessions cannot be negative'
              } as ApiResponse);
              return;
            }
            
            totalBreakdownMinutes += platform.minutes;
          }

          // If totalMinutes is being updated, validate against breakdown
          if (updateData.totalMinutes !== undefined) {
            if (Math.abs(totalBreakdownMinutes - updateData.totalMinutes) > 5) {
              res.status(400).json({
                success: false,
                error: 'Platform breakdown total does not match total minutes'
              } as ApiResponse);
              return;
            }
          }
        }
      }

      // First, check if the entry exists and belongs to the user
      const existingEntry = await ScreenTimeEntryModel.findById(entryId);
      if (existingEntry.userId !== authReq.user.userId) {
        res.status(403).json({
          success: false,
          error: 'Access denied'
        } as ApiResponse);
        return;
      }

      // Update the entry
      const updatedEntry = await ScreenTimeEntryModel.update(entryId, updateData);

      res.json({
        success: true,
        data: updatedEntry,
        message: 'Screen time entry updated successfully'
      } as ApiResponse);

    } catch (error) {
      console.error('Update screen time entry error:', error);

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else if (error instanceof Error && error.message === 'Screen time entry not found') {
        res.status(404).json({
          success: false,
          error: 'Screen time entry not found'
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to update screen time entry'
        } as ApiResponse);
      }
    }
  }

  /**
   * Delete a screen time entry
   */
  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const entryId = parseInt(req.params.id);
      if (isNaN(entryId)) {
        res.status(400).json({
          success: false,
          error: 'Invalid entry ID'
        } as ApiResponse);
        return;
      }

      // First, check if the entry exists and belongs to the user
      const existingEntry = await ScreenTimeEntryModel.findById(entryId);
      if (existingEntry.userId !== authReq.user.userId) {
        res.status(403).json({
          success: false,
          error: 'Access denied'
        } as ApiResponse);
        return;
      }

      // Delete the entry
      await ScreenTimeEntryModel.delete(entryId);

      res.json({
        success: true,
        message: 'Screen time entry deleted successfully'
      } as ApiResponse);

    } catch (error) {
      console.error('Delete screen time entry error:', error);

      if (error instanceof Error && error.message === 'Screen time entry not found') {
        res.status(404).json({
          success: false,
          error: 'Screen time entry not found'
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to delete screen time entry'
        } as ApiResponse);
      }
    }
  }

  /**
   * Get screen time statistics for the user
   */
  static async getStats(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const days = parseInt(req.query.days as string) || 30;

      if (days < 1 || days > 365) {
        res.status(400).json({
          success: false,
          error: 'Days must be between 1 and 365'
        } as ApiResponse);
        return;
      }

      const averageScreenTime = await ScreenTimeEntryModel.getAverageForUser(authReq.user.userId, days);
      const totalScreenTime = await ScreenTimeEntryModel.getTotalForUser(authReq.user.userId, days);

      res.json({
        success: true,
        data: {
          averageScreenTime: Math.round(averageScreenTime * 100) / 100, // Round to 2 decimal places
          totalScreenTime,
          period: `${days} days`
        }
      } as ApiResponse);

    } catch (error) {
      console.error('Get screen time stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get screen time statistics'
      } as ApiResponse);
    }
  }

  /**
   * Get platform breakdown statistics for the user
   */
  static async getPlatformBreakdown(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const days = parseInt(req.query.days as string) || 30;

      if (days < 1 || days > 365) {
        res.status(400).json({
          success: false,
          error: 'Days must be between 1 and 365'
        } as ApiResponse);
        return;
      }

      const platformBreakdown = await ScreenTimeEntryModel.getPlatformBreakdownForUser(authReq.user.userId, days);

      res.json({
        success: true,
        data: {
          platformBreakdown,
          period: `${days} days`
        }
      } as ApiResponse);

    } catch (error) {
      console.error('Get platform breakdown error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get platform breakdown'
      } as ApiResponse);
    }
  }
}