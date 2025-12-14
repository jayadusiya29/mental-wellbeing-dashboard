import { Router } from 'express';
import authRoutes from './auth';
import moodRoutes from './mood';
import screentimeRoutes from './screentime';
import wellnessRoutes from './wellness';
import insightsRoutes from './insights';
import recommendationsRoutes from './recommendations';
import trendsRoutes from './trends';
import backupRoutes from './backup';
import exportRoutes from './export';

const router = Router();

// Mount auth routes
router.use('/auth', authRoutes);

// Mount mood routes
router.use('/mood', moodRoutes);

// Mount screen time routes
router.use('/screentime', screentimeRoutes);

// Mount wellness routes
router.use('/wellness', wellnessRoutes);

// Mount insights routes
router.use('/insights', insightsRoutes);

// Mount recommendations routes
router.use('/recommendations', recommendationsRoutes);

// Mount trends routes
router.use('/trends', trendsRoutes);

// Mount backup routes
router.use('/backup', backupRoutes);

// Mount export routes
router.use('/export', exportRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is healthy',
    timestamp: new Date().toISOString()
  });
});

export default router;