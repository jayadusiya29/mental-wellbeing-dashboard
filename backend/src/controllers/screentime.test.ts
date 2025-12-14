import request from 'supertest';
import express from 'express';
import { ScreenTimeController } from './screentime';
import { ScreenTimeEntryModel } from '../models/ScreenTimeEntry';
import { authenticateToken } from '../middleware/auth';
import { CreateScreenTimeRequest, UpdateScreenTimeRequest, ScreenTimeEntry, PlatformUsage } from '../models/types';

// Mock the ScreenTimeEntryModel
jest.mock('../models/ScreenTimeEntry');
const mockScreenTimeEntryModel = ScreenTimeEntryModel as jest.Mocked<typeof ScreenTimeEntryModel>;

// Mock the auth middleware
jest.mock('../middleware/auth');
const mockAuthenticateToken = authenticateToken as jest.MockedFunction<typeof authenticateToken>;

// Create test app
const app = express();
app.use(express.json());

// Mock auth middleware to add user to request
mockAuthenticateToken.mockImplementation(async (req: any, res, next) => {
  req.user = { userId: 1, email: 'test@example.com' };
  next();
});

// Set up routes
app.post('/screentime', mockAuthenticateToken, ScreenTimeController.create);
app.get('/screentime', mockAuthenticateToken, ScreenTimeController.getUserEntries);
app.get('/screentime/stats', mockAuthenticateToken, ScreenTimeController.getStats);
app.get('/screentime/platform-breakdown', mockAuthenticateToken, ScreenTimeController.getPlatformBreakdown);
app.get('/screentime/:id', mockAuthenticateToken, ScreenTimeController.getById);
app.get('/screentime/date/:date', mockAuthenticateToken, ScreenTimeController.getByDate);
app.put('/screentime/:id', mockAuthenticateToken, ScreenTimeController.update);
app.delete('/screentime/:id', mockAuthenticateToken, ScreenTimeController.delete);

describe('ScreenTimeController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockScreenTimeEntry: ScreenTimeEntry = {
    id: 1,
    userId: 1,
    date: new Date('2024-01-15'),
    totalMinutes: 120,
    platformBreakdown: [
      { platform: 'Instagram', minutes: 60, sessions: 3 },
      { platform: 'TikTok', minutes: 60, sessions: 2 }
    ],
    createdAt: new Date(),
    updatedAt: new Date()
  };

  // Expected response format (dates as strings)
  const expectedResponseEntry = {
    id: 1,
    userId: 1,
    date: '2024-01-15T00:00:00.000Z',
    totalMinutes: 120,
    platformBreakdown: [
      { platform: 'Instagram', minutes: 60, sessions: 3 },
      { platform: 'TikTok', minutes: 60, sessions: 2 }
    ],
    createdAt: expect.any(String),
    updatedAt: expect.any(String)
  };

  describe('POST /screentime', () => {
    it('should create a new screen time entry successfully', async () => {
      const entryData: CreateScreenTimeRequest = {
        date: '2024-01-15',
        totalMinutes: 120,
        platformBreakdown: [
          { platform: 'Instagram', minutes: 60, sessions: 3 },
          { platform: 'TikTok', minutes: 60, sessions: 2 }
        ]
      };

      mockScreenTimeEntryModel.create.mockResolvedValue(mockScreenTimeEntry);

      const response = await request(app)
        .post('/screentime')
        .send(entryData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(expectedResponseEntry);
      expect(response.body.message).toBe('Screen time entry created successfully');
      expect(mockScreenTimeEntryModel.create).toHaveBeenCalledWith(1, entryData);
    });

    it('should reject invalid screen time values', async () => {
      const entryData: CreateScreenTimeRequest = {
        date: '2024-01-15',
        totalMinutes: 1500, // Invalid: exceeds 24 hours
        platformBreakdown: []
      };

      const response = await request(app)
        .post('/screentime')
        .send(entryData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Screen time must be between 0 and 1440 minutes');
    });

    it('should reject negative screen time values', async () => {
      const entryData: CreateScreenTimeRequest = {
        date: '2024-01-15',
        totalMinutes: -30, // Invalid: negative value
        platformBreakdown: []
      };

      const response = await request(app)
        .post('/screentime')
        .send(entryData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Screen time must be between 0 and 1440 minutes');
    });

    it('should reject future dates', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);
      
      const entryData: CreateScreenTimeRequest = {
        date: futureDate.toISOString().split('T')[0],
        totalMinutes: 120,
        platformBreakdown: []
      };

      const response = await request(app)
        .post('/screentime')
        .send(entryData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Date cannot be in the future');
    });

    it('should validate platform breakdown totals', async () => {
      const entryData: CreateScreenTimeRequest = {
        date: '2024-01-15',
        totalMinutes: 120,
        platformBreakdown: [
          { platform: 'Instagram', minutes: 60, sessions: 3 },
          { platform: 'TikTok', minutes: 80, sessions: 2 } // Total: 140, doesn't match totalMinutes: 120
        ]
      };

      const response = await request(app)
        .post('/screentime')
        .send(entryData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Platform breakdown total does not match total minutes');
    });
  });

  describe('GET /screentime', () => {
    it('should get screen time entries for authenticated user', async () => {
      const mockEntries = [mockScreenTimeEntry];
      mockScreenTimeEntryModel.findByUser.mockResolvedValue(mockEntries);

      const response = await request(app)
        .get('/screentime');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([expectedResponseEntry]);
      expect(mockScreenTimeEntryModel.findByUser).toHaveBeenCalledWith(1, 30, 0);
    });

    it('should get screen time entries with date range', async () => {
      const mockEntries = [mockScreenTimeEntry];
      mockScreenTimeEntryModel.findByUserInDateRange.mockResolvedValue(mockEntries);

      const response = await request(app)
        .get('/screentime')
        .query({
          startDate: '2024-01-01',
          endDate: '2024-01-31'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([expectedResponseEntry]);
      expect(mockScreenTimeEntryModel.findByUserInDateRange).toHaveBeenCalledWith(1, '2024-01-01', '2024-01-31');
    });
  });

  describe('GET /screentime/:id', () => {
    it('should get screen time entry by ID for authorized user', async () => {
      mockScreenTimeEntryModel.findById.mockResolvedValue(mockScreenTimeEntry);

      const response = await request(app)
        .get('/screentime/1');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(expectedResponseEntry);
    });

    it('should deny access to other users entries', async () => {
      const otherUserEntry = { ...mockScreenTimeEntry, userId: 2 };
      mockScreenTimeEntryModel.findById.mockResolvedValue(otherUserEntry);

      const response = await request(app)
        .get('/screentime/1');

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Access denied');
    });

    it('should return 404 for non-existent entry', async () => {
      mockScreenTimeEntryModel.findById.mockRejectedValue(new Error('Screen time entry not found'));

      const response = await request(app)
        .get('/screentime/999');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Screen time entry not found');
    });
  });

  describe('GET /screentime/date/:date', () => {
    it('should get screen time entry by date', async () => {
      mockScreenTimeEntryModel.findByUserAndDate.mockResolvedValue(mockScreenTimeEntry);

      const response = await request(app)
        .get('/screentime/date/2024-01-15');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(expectedResponseEntry);
      expect(mockScreenTimeEntryModel.findByUserAndDate).toHaveBeenCalledWith(1, '2024-01-15');
    });

    it('should return 404 for date with no entry', async () => {
      mockScreenTimeEntryModel.findByUserAndDate.mockRejectedValue(new Error('Screen time entry not found'));

      const response = await request(app)
        .get('/screentime/date/2024-01-16');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('No screen time entry found for this date');
    });
  });

  describe('PUT /screentime/:id', () => {
    it('should update screen time entry successfully', async () => {
      const updateData: UpdateScreenTimeRequest = {
        totalMinutes: 150,
        platformBreakdown: [
          { platform: 'Instagram', minutes: 90, sessions: 4 },
          { platform: 'TikTok', minutes: 60, sessions: 2 }
        ]
      };

      const updatedEntry = { ...mockScreenTimeEntry, ...updateData };
      const expectedUpdatedEntry = {
        ...expectedResponseEntry,
        totalMinutes: 150,
        platformBreakdown: [
          { platform: 'Instagram', minutes: 90, sessions: 4 },
          { platform: 'TikTok', minutes: 60, sessions: 2 }
        ]
      };
      
      mockScreenTimeEntryModel.findById.mockResolvedValue(mockScreenTimeEntry);
      mockScreenTimeEntryModel.update.mockResolvedValue(updatedEntry);

      const response = await request(app)
        .put('/screentime/1')
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(expectedUpdatedEntry);
      expect(response.body.message).toBe('Screen time entry updated successfully');
    });

    it('should deny update access to other users entries', async () => {
      const otherUserEntry = { ...mockScreenTimeEntry, userId: 2 };
      mockScreenTimeEntryModel.findById.mockResolvedValue(otherUserEntry);

      const updateData: UpdateScreenTimeRequest = {
        totalMinutes: 150
      };

      const response = await request(app)
        .put('/screentime/1')
        .send(updateData);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Access denied');
    });
  });

  describe('DELETE /screentime/:id', () => {
    it('should delete screen time entry successfully', async () => {
      mockScreenTimeEntryModel.findById.mockResolvedValue(mockScreenTimeEntry);
      mockScreenTimeEntryModel.delete.mockResolvedValue(undefined);

      const response = await request(app)
        .delete('/screentime/1');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Screen time entry deleted successfully');
      expect(mockScreenTimeEntryModel.delete).toHaveBeenCalledWith(1);
    });

    it('should deny delete access to other users entries', async () => {
      const otherUserEntry = { ...mockScreenTimeEntry, userId: 2 };
      mockScreenTimeEntryModel.findById.mockResolvedValue(otherUserEntry);

      const response = await request(app)
        .delete('/screentime/1');

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Access denied');
    });
  });

  describe('GET /screentime/stats', () => {
    it('should get screen time statistics', async () => {
      mockScreenTimeEntryModel.getAverageForUser.mockResolvedValue(125.5);
      mockScreenTimeEntryModel.getTotalForUser.mockResolvedValue(3765);

      const response = await request(app)
        .get('/screentime/stats')
        .query({ days: 30 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual({
        averageScreenTime: 125.5,
        totalScreenTime: 3765,
        period: '30 days'
      });
    });

    it('should validate days parameter', async () => {
      const response = await request(app)
        .get('/screentime/stats')
        .query({ days: 400 }); // Invalid: exceeds 365

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Days must be between 1 and 365');
    });
  });

  describe('GET /screentime/platform-breakdown', () => {
    it('should get platform breakdown statistics', async () => {
      const mockPlatformBreakdown: PlatformUsage[] = [
        { platform: 'Instagram', minutes: 1800, sessions: 45 },
        { platform: 'TikTok', minutes: 1200, sessions: 30 }
      ];

      mockScreenTimeEntryModel.getPlatformBreakdownForUser.mockResolvedValue(mockPlatformBreakdown);

      const response = await request(app)
        .get('/screentime/platform-breakdown')
        .query({ days: 30 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual({
        platformBreakdown: mockPlatformBreakdown,
        period: '30 days'
      });
    });
  });
});