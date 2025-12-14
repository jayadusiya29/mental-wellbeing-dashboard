import { Request, Response } from 'express';
import { MoodEntryModel } from '../models/MoodEntry';
import { ValidationUtils, ValidationError } from '../utils/validation';
import { CreateMoodEntryRequest, UpdateMoodEntryRequest, ApiResponse, AuthenticatedRequest, PaginatedResponse } from '../models/types';

export class MoodController {
  /**
   * Create a new mood entry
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

      const entryData: CreateMoodEntryRequest = req.body;

      // Validate input data
      ValidationUtils.validateMoodEntry(entryData);

      // Create mood entry
      const moodEntry = await MoodEntryModel.create(authReq.user.userId, entryData);

      res.status(201).json({
        success: true,
        data: moodEntry,
        message: 'Mood entry created successfully'
      } as ApiResponse);

    } catch (error) {
      console.error('Create mood entry error:', error);

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to create mood entry'
        } as ApiResponse);
      }
    }
  }

  /**
   * Get mood entries for the authenticated user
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
        
        entries = await MoodEntryModel.findByUserInDateRange(
          authReq.user.userId, 
          startDate, 
          endDate
        );
      } else {
        entries = await MoodEntryModel.findByUser(authReq.user.userId, limit, offset);
      }

      // For paginated response, we'd need to get total count
      // For now, return simple response
      res.json({
        success: true,
        data: entries
      } as ApiResponse);

    } catch (error) {
      console.error('Get mood entries error:', error);

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get mood entries'
        } as ApiResponse);
      }
    }
  }

  /**
   * Get a specific mood entry by ID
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

      const entry = await MoodEntryModel.findById(entryId);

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
      console.error('Get mood entry error:', error);

      if (error instanceof Error && error.message === 'Mood entry not found') {
        res.status(404).json({
          success: false,
          error: 'Mood entry not found'
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get mood entry'
        } as ApiResponse);
      }
    }
  }

  /**
   * Get mood entry for a specific date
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

      const entry = await MoodEntryModel.findByUserAndDate(authReq.user.userId, date);

      res.json({
        success: true,
        data: entry
      } as ApiResponse);

    } catch (error) {
      console.error('Get mood entry by date error:', error);

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else if (error instanceof Error && error.message === 'Mood entry not found') {
        res.status(404).json({
          success: false,
          error: 'No mood entry found for this date'
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get mood entry'
        } as ApiResponse);
      }
    }
  }

  /**
   * Update a mood entry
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

      const updateData: UpdateMoodEntryRequest = req.body;

      // Validate update data
      if (updateData.moodScore !== undefined) {
        ValidationUtils.validateMoodScore(updateData.moodScore);
      }

      if (updateData.notes !== undefined && updateData.notes.length > 1000) {
        res.status(400).json({
          success: false,
          error: 'Notes must be less than 1000 characters'
        } as ApiResponse);
        return;
      }

      if (updateData.factors !== undefined && updateData.factors.length > 10) {
        res.status(400).json({
          success: false,
          error: 'Maximum 10 factors allowed'
        } as ApiResponse);
        return;
      }

      // First, check if the entry exists and belongs to the user
      const existingEntry = await MoodEntryModel.findById(entryId);
      if (existingEntry.userId !== authReq.user.userId) {
        res.status(403).json({
          success: false,
          error: 'Access denied'
        } as ApiResponse);
        return;
      }

      // Update the entry
      const updatedEntry = await MoodEntryModel.update(entryId, updateData);

      res.json({
        success: true,
        data: updatedEntry,
        message: 'Mood entry updated successfully'
      } as ApiResponse);

    } catch (error) {
      console.error('Update mood entry error:', error);

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message
        } as ApiResponse);
      } else if (error instanceof Error && error.message === 'Mood entry not found') {
        res.status(404).json({
          success: false,
          error: 'Mood entry not found'
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to update mood entry'
        } as ApiResponse);
      }
    }
  }

  /**
   * Delete a mood entry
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
      const existingEntry = await MoodEntryModel.findById(entryId);
      if (existingEntry.userId !== authReq.user.userId) {
        res.status(403).json({
          success: false,
          error: 'Access denied'
        } as ApiResponse);
        return;
      }

      // Delete the entry
      await MoodEntryModel.delete(entryId);

      res.json({
        success: true,
        message: 'Mood entry deleted successfully'
      } as ApiResponse);

    } catch (error) {
      console.error('Delete mood entry error:', error);

      if (error instanceof Error && error.message === 'Mood entry not found') {
        res.status(404).json({
          success: false,
          error: 'Mood entry not found'
        } as ApiResponse);
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to delete mood entry'
        } as ApiResponse);
      }
    }
  }

  /**
   * Get mood statistics for the user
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

      const averageMood = await MoodEntryModel.getAverageForUser(authReq.user.userId, days);

      res.json({
        success: true,
        data: {
          averageMood: Math.round(averageMood * 100) / 100, // Round to 2 decimal places
          period: `${days} days`
        }
      } as ApiResponse);

    } catch (error) {
      console.error('Get mood stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get mood statistics'
      } as ApiResponse);
    }
  }
}