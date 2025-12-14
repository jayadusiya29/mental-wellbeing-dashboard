import { Request, Response } from 'express';
import { WellnessService } from '../services/WellnessService';
import { ApiResponse, AuthenticatedRequest } from '../models/types';

export class WellnessController {
  /**
   * Get wellness score for the authenticated user
   */
  static async getWellnessScore(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      const wellnessScore = await WellnessService.calculateWellnessScore(authReq.user.userId);

      res.json({
        success: true,
        data: wellnessScore
      } as ApiResponse);

    } catch (error) {
      console.error('Get wellness score error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to calculate wellness score'
      } as ApiResponse);
    }
  }
}