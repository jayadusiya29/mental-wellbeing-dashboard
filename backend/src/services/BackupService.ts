import fs from 'fs/promises';
import path from 'path';
import { pool } from '../config/database';
import { EncryptionUtils, EncryptionError } from '../utils/encryption';
import { User, MoodEntry, ScreenTimeEntry, Insight, Recommendation } from '../models/types';

export interface BackupMetadata {
  version: string;
  timestamp: string;
  userId: number;
  dataTypes: string[];
  checksum: string;
}

export interface BackupData {
  metadata: BackupMetadata;
  user: User;
  moodEntries: MoodEntry[];
  screenTimeEntries: ScreenTimeEntry[];
  insights: Insight[];
  recommendations: Recommendation[];
}

export interface BackupResult {
  success: boolean;
  backupId: string;
  filePath?: string;
  error?: string;
}

export interface RestoreResult {
  success: boolean;
  restoredRecords: {
    moodEntries: number;
    screenTimeEntries: number;
    insights: number;
    recommendations: number;
  };
  error?: string;
}

export class BackupError extends Error {
  constructor(message: string, public statusCode: number = 500) {
    super(message);
    this.name = 'BackupError';
  }
}

export class BackupService {
  private static readonly BACKUP_VERSION = '1.0.0';
  private static readonly BACKUP_DIR = process.env.BACKUP_DIR || './backups';
  private static readonly MAX_BACKUP_AGE_DAYS = parseInt(process.env.MAX_BACKUP_AGE_DAYS || '30');

  /**
   * Initialize backup directory
   */
  static async initializeBackupDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.BACKUP_DIR, { recursive: true });
    } catch (error) {
      throw new BackupError('Failed to initialize backup directory');
    }
  }

  /**
   * Create a complete backup for a user
   */
  static async createUserBackup(userId: number): Promise<BackupResult> {
    try {
      await this.initializeBackupDirectory();

      // Fetch all user data
      const backupData = await this.fetchUserData(userId);
      
      // Generate backup ID and file path
      const backupId = `backup_${userId}_${Date.now()}`;
      const fileName = `${backupId}.enc`;
      const filePath = path.join(this.BACKUP_DIR, fileName);

      // Create checksum for data integrity
      const dataString = JSON.stringify(backupData);
      const checksum = EncryptionUtils.createSignature(dataString);
      
      // Add metadata
      const metadata: BackupMetadata = {
        version: this.BACKUP_VERSION,
        timestamp: new Date().toISOString(),
        userId,
        dataTypes: ['user', 'moodEntries', 'screenTimeEntries', 'insights', 'recommendations'],
        checksum
      };

      const completeBackup: BackupData = {
        metadata,
        ...backupData
      };

      // Encrypt and save backup
      const encryptedData = EncryptionUtils.encryptJSON(completeBackup);
      await fs.writeFile(filePath, encryptedData, 'utf8');

      return {
        success: true,
        backupId,
        filePath
      };
    } catch (error) {
      return {
        success: false,
        backupId: '',
        error: error instanceof Error ? error.message : 'Unknown backup error'
      };
    }
  }

  /**
   * Restore user data from backup
   */
  static async restoreUserBackup(userId: number, backupFilePath: string): Promise<RestoreResult> {
    try {
      // Read and decrypt backup file
      const encryptedData = await fs.readFile(backupFilePath, 'utf8');
      const backupData: BackupData = EncryptionUtils.decryptJSON(encryptedData);

      // Verify backup integrity
      const isValid = await this.verifyBackupIntegrity(backupData);
      if (!isValid) {
        throw new BackupError('Backup file integrity check failed');
      }

      // Verify user ownership
      if (backupData.metadata.userId !== userId) {
        throw new BackupError('Backup does not belong to the specified user');
      }

      // Restore data
      const restoredRecords = await this.restoreUserData(userId, backupData);

      return {
        success: true,
        restoredRecords
      };
    } catch (error) {
      return {
        success: false,
        restoredRecords: {
          moodEntries: 0,
          screenTimeEntries: 0,
          insights: 0,
          recommendations: 0
        },
        error: error instanceof Error ? error.message : 'Unknown restore error'
      };
    }
  }

  /**
   * List available backups for a user
   */
  static async listUserBackups(userId: number): Promise<BackupMetadata[]> {
    try {
      await this.initializeBackupDirectory();
      
      const files = await fs.readdir(this.BACKUP_DIR);
      const userBackups: BackupMetadata[] = [];

      for (const file of files) {
        if (file.startsWith(`backup_${userId}_`) && file.endsWith('.enc')) {
          try {
            const filePath = path.join(this.BACKUP_DIR, file);
            const encryptedData = await fs.readFile(filePath, 'utf8');
            const backupData: BackupData = EncryptionUtils.decryptJSON(encryptedData);
            userBackups.push(backupData.metadata);
          } catch (error) {
            // Skip corrupted backup files
            continue;
          }
        }
      }

      // Sort by timestamp (newest first)
      return userBackups.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (error) {
      throw new BackupError('Failed to list user backups');
    }
  }

  /**
   * Delete old backups
   */
  static async cleanupOldBackups(): Promise<number> {
    try {
      await this.initializeBackupDirectory();
      
      const files = await fs.readdir(this.BACKUP_DIR);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.MAX_BACKUP_AGE_DAYS);
      
      let deletedCount = 0;

      for (const file of files) {
        if (file.endsWith('.enc')) {
          const filePath = path.join(this.BACKUP_DIR, file);
          const stats = await fs.stat(filePath);
          
          if (stats.mtime < cutoffDate) {
            await fs.unlink(filePath);
            deletedCount++;
          }
        }
      }

      return deletedCount;
    } catch (error) {
      throw new BackupError('Failed to cleanup old backups');
    }
  }

  /**
   * Fetch all user data for backup
   */
  private static async fetchUserData(userId: number): Promise<Omit<BackupData, 'metadata'>> {
    const connection = await pool.getConnection();
    
    try {
      // Fetch user data
      const [userRows] = await connection.execute(
        'SELECT * FROM users WHERE id = ?',
        [userId]
      );
      const user = (userRows as any[])[0];
      
      if (!user) {
        throw new BackupError('User not found');
      }

      // Fetch mood entries
      const [moodRows] = await connection.execute(
        'SELECT * FROM mood_entries WHERE user_id = ? ORDER BY entry_date DESC',
        [userId]
      );

      // Fetch screen time entries
      const [screenTimeRows] = await connection.execute(
        'SELECT * FROM screentime_entries WHERE user_id = ? ORDER BY entry_date DESC',
        [userId]
      );

      // Fetch insights
      const [insightRows] = await connection.execute(
        'SELECT * FROM insights WHERE user_id = ? ORDER BY generated_at DESC',
        [userId]
      );

      // Fetch recommendations
      const [recommendationRows] = await connection.execute(
        'SELECT * FROM recommendations WHERE user_id = ? ORDER BY generated_at DESC',
        [userId]
      );

      return {
        user: user as User,
        moodEntries: moodRows as MoodEntry[],
        screenTimeEntries: screenTimeRows as ScreenTimeEntry[],
        insights: insightRows as Insight[],
        recommendations: recommendationRows as Recommendation[]
      };
    } finally {
      connection.release();
    }
  }

  /**
   * Restore user data from backup
   */
  private static async restoreUserData(userId: number, backupData: BackupData): Promise<RestoreResult['restoredRecords']> {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      let moodEntries = 0;
      let screenTimeEntries = 0;
      let insights = 0;
      let recommendations = 0;

      // Restore mood entries
      for (const entry of backupData.moodEntries) {
        await connection.execute(
          `INSERT INTO mood_entries (user_id, entry_date, mood_score, notes, factors, created_at, updated_at) 
           VALUES (?, ?, ?, ?, ?, ?, ?) 
           ON DUPLICATE KEY UPDATE 
           mood_score = VALUES(mood_score), 
           notes = VALUES(notes), 
           factors = VALUES(factors), 
           updated_at = VALUES(updated_at)`,
          [
            userId,
            entry.date,
            entry.moodScore,
            entry.notes || null,
            entry.factors ? JSON.stringify(entry.factors) : null,
            entry.createdAt,
            entry.updatedAt
          ]
        );
        moodEntries++;
      }

      // Restore screen time entries
      for (const entry of backupData.screenTimeEntries) {
        await connection.execute(
          `INSERT INTO screentime_entries (user_id, entry_date, total_minutes, platform_breakdown, created_at, updated_at) 
           VALUES (?, ?, ?, ?, ?, ?) 
           ON DUPLICATE KEY UPDATE 
           total_minutes = VALUES(total_minutes), 
           platform_breakdown = VALUES(platform_breakdown), 
           updated_at = VALUES(updated_at)`,
          [
            userId,
            entry.date,
            entry.totalMinutes,
            entry.platformBreakdown ? JSON.stringify(entry.platformBreakdown) : null,
            entry.createdAt,
            entry.updatedAt
          ]
        );
        screenTimeEntries++;
      }

      // Restore insights (skip duplicates by checking title and generated_at)
      for (const insight of backupData.insights) {
        const [existing] = await connection.execute(
          'SELECT id FROM insights WHERE user_id = ? AND title = ? AND generated_at = ?',
          [userId, insight.title, insight.generatedAt]
        );
        
        if ((existing as any[]).length === 0) {
          await connection.execute(
            'INSERT INTO insights (user_id, insight_type, title, description, severity, data_support, generated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
              userId,
              insight.type,
              insight.title,
              insight.description,
              insight.severity,
              insight.dataSupport || null,
              insight.generatedAt
            ]
          );
          insights++;
        }
      }

      // Restore recommendations (skip duplicates by checking title and generated_at)
      for (const recommendation of backupData.recommendations) {
        const [existing] = await connection.execute(
          'SELECT id FROM recommendations WHERE user_id = ? AND title = ? AND generated_at = ?',
          [userId, recommendation.title, recommendation.generatedAt]
        );
        
        if ((existing as any[]).length === 0) {
          await connection.execute(
            'INSERT INTO recommendations (user_id, category, title, description, target_metric, expected_impact, priority, generated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
              userId,
              recommendation.category,
              recommendation.title,
              recommendation.description,
              recommendation.targetMetric || null,
              recommendation.expectedImpact || null,
              recommendation.priority,
              recommendation.generatedAt
            ]
          );
          recommendations++;
        }
      }

      await connection.commit();

      return {
        moodEntries,
        screenTimeEntries,
        insights,
        recommendations
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Verify backup integrity
   */
  private static async verifyBackupIntegrity(backupData: BackupData): Promise<boolean> {
    try {
      // Create a copy without metadata for checksum verification
      const dataForChecksum = {
        user: backupData.user,
        moodEntries: backupData.moodEntries,
        screenTimeEntries: backupData.screenTimeEntries,
        insights: backupData.insights,
        recommendations: backupData.recommendations
      };

      const dataString = JSON.stringify(dataForChecksum);
      return EncryptionUtils.verifySignature(dataString, backupData.metadata.checksum);
    } catch (error) {
      return false;
    }
  }
}