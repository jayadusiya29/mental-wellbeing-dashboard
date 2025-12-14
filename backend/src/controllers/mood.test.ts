import request from 'supertest';
import app from '../index';
import { MoodEntryModel } from '../models/MoodEntry';
import { UserModel } from '../models/User';
import { AuthUtils } from '../utils/auth';

// Mock the database models
jest.mock('../models/MoodEntry');
jest.mock('../models/User');

const mockMoodEntryModel = MoodEntryModel as jest.Mocked<typeof MoodEntryModel>;
const mockUserModel = UserModel as jest.Mocked<typeof UserModel>;

describe('Mood Controller', () => {
  let authToken: string;
  const mockUserId = 1;
  const mockUserEmail = 'test@example.com';

  beforeEach(() => {
    // Generate a valid auth token for testing
    authToken = AuthUtils.generateToken(mockUserId, mockUserEmail);
    
    // Reset all mocks
    jest.clearAllMocks();
    
    // Mock user exists for authentication
    mockUserModel.findById.mockResolvedValue({
      id: mockUserId,
      email: mockUserEmail,
      firstName: 'Test',
      lastName: 'User',
      passwordHash: 'hashed',
      timezone: 'UTC',
      preferences: {
        theme: 'light',
        notifications: true,
        dataRetention: 365,
        privacyLevel: 'private'
      },
      createdAt: new Date(),
      updatedAt: new Date()
    });
  });

  describe('POST /api/mood', () => {
    it('should create a new mood entry successfully', async () => {
      const mockMoodEntry = {
        id: 1,
        userId: mockUserId,
        date: new Date('2024-01-15'),
        moodScore: 8,
        notes: 'Feeling great today!',
        factors: ['Exercise', 'Good sleep'],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockMoodEntryModel.create.mockResolvedValue(mockMoodEntry);

      const response = await request(app)
        .post('/api/mood')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          date: '2024-01-15',
          moodScore: 8,
          notes: 'Feeling great today!',
          factors: ['Exercise', 'Good sleep']
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual({
        ...mockMoodEntry,
        date: mockMoodEntry.date.toISOString(),
        createdAt: mockMoodEntry.createdAt.toISOString(),
        updatedAt: mockMoodEntry.updatedAt.toISOString()
      });
      expect(response.body.message).toBe('Mood entry created successfully');
      expect(mockMoodEntryModel.create).toHaveBeenCalledWith(mockUserId, {
        date: '2024-01-15',
        moodScore: 8,
        notes: 'Feeling great today!',
        factors: ['Exercise', 'Good sleep']
      });
    });

    it('should reject invalid mood scores', async () => {
      const response = await request(app)
        .post('/api/mood')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          date: '2024-01-15',
          moodScore: 15, // Invalid score
          notes: 'Test'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Mood score must be an integer between 1 and 10');
    });

    it('should reject requests without authentication', async () => {
      const response = await request(app)
        .post('/api/mood')
        .send({
          date: '2024-01-15',
          moodScore: 8
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('No authorization header provided');
    });
  });

  describe('GET /api/mood', () => {
    it('should get mood entries for authenticated user', async () => {
      const mockEntries = [
        {
          id: 1,
          userId: mockUserId,
          date: new Date('2024-01-15'),
          moodScore: 8,
          notes: 'Great day',
          factors: ['Exercise'],
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 2,
          userId: mockUserId,
          date: new Date('2024-01-14'),
          moodScore: 6,
          notes: 'Okay day',
          factors: ['Work stress'],
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      mockMoodEntryModel.findByUser.mockResolvedValue(mockEntries);

      const response = await request(app)
        .get('/api/mood')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockEntries.map(entry => ({
        ...entry,
        date: entry.date.toISOString(),
        createdAt: entry.createdAt.toISOString(),
        updatedAt: entry.updatedAt.toISOString()
      })));
      expect(mockMoodEntryModel.findByUser).toHaveBeenCalledWith(mockUserId, 30, 0);
    });

    it('should get mood entries with date range filter', async () => {
      const mockEntries = [
        {
          id: 1,
          userId: mockUserId,
          date: new Date('2024-01-15'),
          moodScore: 8,
          notes: 'Great day',
          factors: ['Exercise'],
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      mockMoodEntryModel.findByUserInDateRange.mockResolvedValue(mockEntries);

      const response = await request(app)
        .get('/api/mood?startDate=2024-01-15&endDate=2024-01-15')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockEntries.map(entry => ({
        ...entry,
        date: entry.date.toISOString(),
        createdAt: entry.createdAt.toISOString(),
        updatedAt: entry.updatedAt.toISOString()
      })));
      expect(mockMoodEntryModel.findByUserInDateRange).toHaveBeenCalledWith(
        mockUserId, 
        '2024-01-15', 
        '2024-01-15'
      );
    });
  });

  describe('GET /api/mood/:id', () => {
    it('should get a specific mood entry', async () => {
      const mockEntry = {
        id: 1,
        userId: mockUserId,
        date: new Date('2024-01-15'),
        moodScore: 8,
        notes: 'Great day',
        factors: ['Exercise'],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockMoodEntryModel.findById.mockResolvedValue(mockEntry);

      const response = await request(app)
        .get('/api/mood/1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual({
        ...mockEntry,
        date: mockEntry.date.toISOString(),
        createdAt: mockEntry.createdAt.toISOString(),
        updatedAt: mockEntry.updatedAt.toISOString()
      });
      expect(mockMoodEntryModel.findById).toHaveBeenCalledWith(1);
    });

    it('should reject access to other users entries', async () => {
      const mockEntry = {
        id: 1,
        userId: 999, // Different user
        date: new Date('2024-01-15'),
        moodScore: 8,
        notes: 'Great day',
        factors: ['Exercise'],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockMoodEntryModel.findById.mockResolvedValue(mockEntry);

      const response = await request(app)
        .get('/api/mood/1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Access denied');
    });
  });

  describe('PUT /api/mood/:id', () => {
    it('should update a mood entry successfully', async () => {
      const existingEntry = {
        id: 1,
        userId: mockUserId,
        date: new Date('2024-01-15'),
        moodScore: 8,
        notes: 'Great day',
        factors: ['Exercise'],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const updatedEntry = {
        ...existingEntry,
        moodScore: 9,
        notes: 'Amazing day!',
        updatedAt: new Date()
      };

      mockMoodEntryModel.findById.mockResolvedValue(existingEntry);
      mockMoodEntryModel.update.mockResolvedValue(updatedEntry);

      const response = await request(app)
        .put('/api/mood/1')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          moodScore: 9,
          notes: 'Amazing day!'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual({
        ...updatedEntry,
        date: updatedEntry.date.toISOString(),
        createdAt: updatedEntry.createdAt.toISOString(),
        updatedAt: updatedEntry.updatedAt.toISOString()
      });
      expect(response.body.message).toBe('Mood entry updated successfully');
    });
  });

  describe('DELETE /api/mood/:id', () => {
    it('should delete a mood entry successfully', async () => {
      const existingEntry = {
        id: 1,
        userId: mockUserId,
        date: new Date('2024-01-15'),
        moodScore: 8,
        notes: 'Great day',
        factors: ['Exercise'],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockMoodEntryModel.findById.mockResolvedValue(existingEntry);
      mockMoodEntryModel.delete.mockResolvedValue(undefined);

      const response = await request(app)
        .delete('/api/mood/1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Mood entry deleted successfully');
      expect(mockMoodEntryModel.delete).toHaveBeenCalledWith(1);
    });
  });

  describe('GET /api/mood/stats', () => {
    it('should get mood statistics', async () => {
      mockMoodEntryModel.getAverageForUser.mockResolvedValue(7.5);

      const response = await request(app)
        .get('/api/mood/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.averageMood).toBe(7.5);
      expect(response.body.data.period).toBe('30 days');
      expect(mockMoodEntryModel.getAverageForUser).toHaveBeenCalledWith(mockUserId, 30);
    });

    it('should get mood statistics for custom period', async () => {
      mockMoodEntryModel.getAverageForUser.mockResolvedValue(8.2);

      const response = await request(app)
        .get('/api/mood/stats?days=7')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.averageMood).toBe(8.2);
      expect(response.body.data.period).toBe('7 days');
      expect(mockMoodEntryModel.getAverageForUser).toHaveBeenCalledWith(mockUserId, 7);
    });
  });
});