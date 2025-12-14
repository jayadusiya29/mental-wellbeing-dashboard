import { Response } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../models/types';
import { InsightService } from '../services/InsightService';

/**
 * Generate insights for the authenticated user
 */
export const generateInsights = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

    const result = await InsightService.generateInsights(userId, daysNum);

    res.json({
      success: true,
      data: result
    } as ApiResponse);
  } catch (error) {
    console.error('Error generating insights:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate insights'
    } as ApiResponse);
  }
};

/**
 * Get existing insights for the authenticated user
 */
export const getInsights = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { type, limit } = req.query;

    // Validate type parameter
    if (type && !['pattern', 'correlation', 'trend'].includes(type as string)) {
      res.status(400).json({
        success: false,
        error: 'Type must be one of: pattern, correlation, trend'
      } as ApiResponse);
      return;
    }

    // Validate limit parameter
    let limitNum: number | undefined;
    if (limit) {
      limitNum = parseInt(limit as string, 10);
      if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
        res.status(400).json({
          success: false,
          error: 'Limit must be a number between 1 and 100'
        } as ApiResponse);
        return;
      }
    }

    const insights = await InsightService.getUserInsights(
      userId,
      type as 'pattern' | 'correlation' | 'trend' | undefined,
      limitNum
    );

    res.json({
      success: true,
      data: insights
    } as ApiResponse);
  } catch (error) {
    console.error('Error fetching insights:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch insights'
    } as ApiResponse);
  }
};

/**
 * Get correlation analysis for the authenticated user
 */
export const getCorrelationAnalysis = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

    const result = await InsightService.generateInsights(userId, daysNum);

    res.json({
      success: true,
      data: {
        correlation: result.correlationData,
        patterns: result.patterns
      }
    } as ApiResponse);
  } catch (error) {
    console.error('Error fetching correlation analysis:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch correlation analysis'
    } as ApiResponse);
  }
};

/**
 * Get insight statistics for the authenticated user
 */
export const getInsightStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const stats = await InsightService.getInsightStats(userId);

    res.json({
      success: true,
      data: stats
    } as ApiResponse);
  } catch (error) {
    console.error('Error fetching insight stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch insight statistics'
    } as ApiResponse);
  }
};

/**
 * Clean up old insights for the authenticated user
 */
export const cleanupInsights = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { days = 30 } = req.body;

    // Validate days parameter
    if (typeof days !== 'number' || days < 1 || days > 365) {
      res.status(400).json({
        success: false,
        error: 'Days must be a number between 1 and 365'
      } as ApiResponse);
      return;
    }

    const deletedCount = await InsightService.cleanupOldInsights(userId, days);

    res.json({
      success: true,
      data: { deletedCount },
      message: `Cleaned up ${deletedCount} old insights`
    } as ApiResponse);
  } catch (error) {
    console.error('Error cleaning up insights:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cleanup insights'
    } as ApiResponse);
  }
};