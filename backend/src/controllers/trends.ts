import { Response } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../models/types';
import { TrendAnalysisService } from '../services/TrendAnalysisService';

/**
 * Get comprehensive trend analysis for the authenticated user
 */
export const getTrendAnalysis = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { days = 30 } = req.query;

    // Validate days parameter
    const daysNum = parseInt(days as string, 10);
    if (isNaN(daysNum) || daysNum < 7 || daysNum > 365) {
      res.status(400).json({
        success: false,
        error: 'Days parameter must be a number between 7 and 365'
      } as ApiResponse);
      return;
    }

    const analysis = await TrendAnalysisService.analyzeTrends(userId, daysNum);

    res.json({
      success: true,
      data: analysis
    } as ApiResponse);
  } catch (error) {
    console.error('Error performing trend analysis:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform trend analysis'
    } as ApiResponse);
  }
};

/**
 * Get trend summary for dashboard display
 */
export const getTrendSummary = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const summary = await TrendAnalysisService.getTrendSummary(userId);

    res.json({
      success: true,
      data: summary
    } as ApiResponse);
  } catch (error) {
    console.error('Error getting trend summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get trend summary'
    } as ApiResponse);
  }
};

/**
 * Get mood predictions for the next few days
 */
export const getMoodPredictions = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { days = 30 } = req.query;

    // Validate days parameter
    const daysNum = parseInt(days as string, 10);
    if (isNaN(daysNum) || daysNum < 7 || daysNum > 365) {
      res.status(400).json({
        success: false,
        error: 'Days parameter must be a number between 7 and 365'
      } as ApiResponse);
      return;
    }

    const analysis = await TrendAnalysisService.analyzeTrends(userId, daysNum);

    res.json({
      success: true,
      data: {
        predictions: analysis.predictions,
        dataQuality: analysis.dataQuality,
        basedOnRegression: analysis.moodTrendRegression
      }
    } as ApiResponse);
  } catch (error) {
    console.error('Error getting mood predictions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get mood predictions'
    } as ApiResponse);
  }
};

/**
 * Get correlation coefficient analysis
 */
export const getCorrelationCoefficient = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { days = 30 } = req.query;

    // Validate days parameter
    const daysNum = parseInt(days as string, 10);
    if (isNaN(daysNum) || daysNum < 7 || daysNum > 365) {
      res.status(400).json({
        success: false,
        error: 'Days parameter must be a number between 7 and 365'
      } as ApiResponse);
      return;
    }

    const analysis = await TrendAnalysisService.analyzeTrends(userId, daysNum);

    res.json({
      success: true,
      data: {
        correlationCoefficient: analysis.correlationCoefficient,
        dataQuality: analysis.dataQuality
      }
    } as ApiResponse);
  } catch (error) {
    console.error('Error getting correlation coefficient:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get correlation coefficient'
    } as ApiResponse);
  }
};