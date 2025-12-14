// Mock environment variables BEFORE importing modules
process.env.BACKUP_DIR = './test-backups';
process.env.MAX_BACKUP_AGE_DAYS = '30';

import { BackupService, BackupError } from './BackupService';
import { EncryptionUtils } from '../utils/encryption';
import fs from 'fs/promises';
import path from 'path';

// Mock dependencies
jest.mock('../config/database', () => ({
  pool: {
    getConnection: jest.fn(),
  }
}));
jest.mock('fs/promises');
jest.mock('../utils/encryption');

const mockFs = fs as jest.Mocked<typeof fs>;
const mockEncryption = EncryptionUtils as jest.Mocked<typeof EncryptionUtils>;

// Import the mocked pool
import { pool } from '../config/database';
const mockPool = pool as jest.Mocked<typeof pool>;

const mockConnection = {
  execute: jest.fn(),
  beginTransaction: jest.fn(),
  commit: jest.fn(),
  rollback: jest.fn(),
  release: jest.fn(),
} as any;

describe('BackupService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPool.getConnection.mockResolvedValue(mockConnection);
    
    // Mock encryption methods
    mockEncryption.encryptJSON.mockImplementation((data) => `encrypted:${JSON.stringify(data)}`);
    mockEncryption.decryptJSON.mockImplementation((data) => JSON.parse(data.replace('encrypted:', '')));
    mockEncryption.createSignature.mockReturnValue('mock-signature');
    mockEncryption.verifySignature.mockReturnValue(true);
  });

  describe('createUserBackup', () => {
    it('should create a backup successfully', async () => {
      const userId = 1;
      const mockUserData = {
        user: { id: 1, email: 'test@example.com', firstName: 'John', lastName: 'Doe' },
        moodEntries: [{ id: 1, userId: 1, moodScore: 8, date: '2023-01-01' }],
        screenTimeEntries: [{ id: 1, userId: 1, totalMinutes: 120, date: '2023-01-01' }],
        insights: [],
        recommendations: []
      };

      // Mock database queries
      mockConnection.execute
        .mockResolvedValueOnce([[mockUserData.user]]) // user query
        .mockResolvedValueOnce([mockUserData.moodEntries]) // mood entries
        .mockResolvedValueOnce([mockUserData.screenTimeEntries]) // screen time entries
        .mockResolvedValueOnce([mockUserData.insights]) // insights
        .mockResolvedValueOnce([mockUserData.recommendations]); // recommendations

      // Mock file system operations
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const result = await BackupService.createUserBackup(userId);

      expect(result.success).toBe(true);
      expect(result.backupId).toMatch(/^backup_1_\d+$/);
      expect(mockFs.mkdir).toHaveBeenCalledWith('./test-backups', { recursive: true });
      expect(mockFs.writeFile).toHaveBeenCalled();
      expect(mockEncryption.encryptJSON).toHaveBeenCalled();
    });

    it('should handle database errors gracefully', async () => {
      const userId = 1;
      mockConnection.execute.mockRejectedValue(new Error('Database error'));

      const result = await BackupService.createUserBackup(userId);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle file system errors gracefully', async () => {
      const userId = 1;
      mockConnection.execute.mockResolvedValue([[]]);
      mockFs.mkdir.mockRejectedValue(new Error('File system error'));

      const result = await BackupService.createUserBackup(userId);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('listUserBackups', () => {
    it('should list user backups successfully', async () => {
      const userId = 1;
      const mockFiles = ['backup_1_1234567890.enc', 'backup_2_1234567891.enc', 'other_file.txt'];
      const mockBackupData = {
        metadata: {
          version: '1.0.0',
          timestamp: '2023-01-01T00:00:00.000Z',
          userId: 1,
          dataTypes: ['mood', 'screentime'],
          checksum: 'mock-checksum'
        }
      };

      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.readdir.mockResolvedValue(mockFiles as any);
      mockFs.readFile.mockResolvedValue('encrypted-backup-data');
      mockEncryption.decryptJSON.mockReturnValue(mockBackupData);

      const result = await BackupService.listUserBackups(userId);

      expect(result).toHaveLength(1); // Only one backup for user 1
      expect(result[0]).toEqual(mockBackupData.metadata);
    });

    it('should handle corrupted backup files gracefully', async () => {
      const userId = 1;
      const mockFiles = ['backup_1_1234567890.enc'];

      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.readdir.mockResolvedValue(mockFiles as any);
      mockFs.readFile.mockRejectedValue(new Error('Corrupted file'));

      const result = await BackupService.listUserBackups(userId);

      expect(result).toHaveLength(0); // Corrupted files should be skipped
    });
  });

  describe('restoreUserBackup', () => {
    it('should restore backup successfully', async () => {
      const userId = 1;
      const backupFilePath = './test-backups/backup_1_1234567890.enc';
      const mockBackupData = {
        metadata: {
          version: '1.0.0',
          timestamp: '2023-01-01T00:00:00.000Z',
          userId: 1,
          dataTypes: ['mood', 'screentime'],
          checksum: 'mock-checksum'
        },
        user: { id: 1, email: 'test@example.com' },
        moodEntries: [{ id: 1, userId: 1, moodScore: 8, date: '2023-01-01' }],
        screenTimeEntries: [{ id: 1, userId: 1, totalMinutes: 120, date: '2023-01-01' }],
        insights: [],
        recommendations: []
      };

      mockFs.readFile.mockResolvedValue('encrypted-backup-data');
      mockEncryption.decryptJSON.mockReturnValue(mockBackupData);
      mockEncryption.verifySignature.mockReturnValue(true);

      // Mock successful database operations
      mockConnection.execute.mockResolvedValue([[]]);

      const result = await BackupService.restoreUserBackup(userId, backupFilePath);

      expect(result.success).toBe(true);
      expect(result.restoredRecords.moodEntries).toBe(1);
      expect(result.restoredRecords.screenTimeEntries).toBe(1);
      expect(mockConnection.beginTransaction).toHaveBeenCalled();
      expect(mockConnection.commit).toHaveBeenCalled();
    });

    it('should reject backup with invalid checksum', async () => {
      const userId = 1;
      const backupFilePath = './test-backups/backup_1_1234567890.enc';
      const mockBackupData = {
        metadata: { userId: 1, checksum: 'invalid-checksum' },
        user: {},
        moodEntries: [],
        screenTimeEntries: [],
        insights: [],
        recommendations: []
      };

      mockFs.readFile.mockResolvedValue('encrypted-backup-data');
      mockEncryption.decryptJSON.mockReturnValue(mockBackupData);
      mockEncryption.verifySignature.mockReturnValue(false);

      const result = await BackupService.restoreUserBackup(userId, backupFilePath);

      expect(result.success).toBe(false);
      expect(result.error).toContain('integrity check failed');
    });

    it('should reject backup for different user', async () => {
      const userId = 1;
      const backupFilePath = './test-backups/backup_2_1234567890.enc';
      const mockBackupData = {
        metadata: { userId: 2, checksum: 'valid-checksum' },
        user: {},
        moodEntries: [],
        screenTimeEntries: [],
        insights: [],
        recommendations: []
      };

      mockFs.readFile.mockResolvedValue('encrypted-backup-data');
      mockEncryption.decryptJSON.mockReturnValue(mockBackupData);
      mockEncryption.verifySignature.mockReturnValue(true);

      const result = await BackupService.restoreUserBackup(userId, backupFilePath);

      expect(result.success).toBe(false);
      expect(result.error).toContain('does not belong to the specified user');
    });

    it('should rollback on database error', async () => {
      const userId = 1;
      const backupFilePath = './test-backups/backup_1_1234567890.enc';
      const mockBackupData = {
        metadata: { userId: 1, checksum: 'valid-checksum' },
        user: {},
        moodEntries: [{ id: 1, userId: 1, moodScore: 8, date: '2023-01-01' }],
        screenTimeEntries: [],
        insights: [],
        recommendations: []
      };

      mockFs.readFile.mockResolvedValue('encrypted-backup-data');
      mockEncryption.decryptJSON.mockReturnValue(mockBackupData);
      mockEncryption.verifySignature.mockReturnValue(true);

      // Mock database error
      mockConnection.execute.mockRejectedValue(new Error('Database error'));

      const result = await BackupService.restoreUserBackup(userId, backupFilePath);

      expect(result.success).toBe(false);
      expect(mockConnection.rollback).toHaveBeenCalled();
    });
  });

  describe('cleanupOldBackups', () => {
    it('should delete old backup files', async () => {
      const mockFiles = ['backup_1_old.enc', 'backup_2_new.enc'];
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 35); // 35 days old
      const newDate = new Date();

      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.readdir.mockResolvedValue(mockFiles as any);
      mockFs.stat
        .mockResolvedValueOnce({ mtime: oldDate } as any) // old file
        .mockResolvedValueOnce({ mtime: newDate } as any); // new file
      mockFs.unlink.mockResolvedValue(undefined);

      const deletedCount = await BackupService.cleanupOldBackups();

      expect(deletedCount).toBe(1);
      expect(mockFs.unlink).toHaveBeenCalledTimes(1);
      expect(mockFs.unlink).toHaveBeenCalledWith(path.join('./test-backups', 'backup_1_old.enc'));
    });

    it('should handle file system errors gracefully', async () => {
      mockFs.mkdir.mockRejectedValue(new Error('File system error'));

      await expect(BackupService.cleanupOldBackups()).rejects.toThrow(BackupError);
    });
  });
});