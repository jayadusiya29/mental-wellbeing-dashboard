import { pool } from '../config/database';
import { User, CreateUserRequest, UserPreferences } from './types';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { EncryptionUtils } from '../utils/encryption';

export class UserModel {
  static async create(userData: CreateUserRequest): Promise<User> {
    const defaultPreferences: UserPreferences = {
      theme: 'light',
      notifications: true,
      dataRetention: 365,
      privacyLevel: 'private'
    };

    const preferences = { ...defaultPreferences, ...userData.preferences };
    
    // Encrypt sensitive personal information
    const encryptedFirstName = EncryptionUtils.encrypt(userData.firstName);
    const encryptedLastName = EncryptionUtils.encrypt(userData.lastName);
    const encryptedPreferences = EncryptionUtils.encryptJSON(preferences);
    
    const query = `
      INSERT INTO users (email, password_hash, first_name, last_name, timezone, preferences)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.execute<ResultSetHeader>(query, [
      userData.email,
      userData.password, // This should be hashed before calling this method
      encryptedFirstName,
      encryptedLastName,
      userData.timezone || 'UTC',
      encryptedPreferences
    ]);

    return this.findById(result.insertId);
  }

  static async findById(id: number): Promise<User> {
    const query = 'SELECT * FROM users WHERE id = ?';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [id]);
    
    if (rows.length === 0) {
      throw new Error('User not found');
    }

    return this.mapRowToUser(rows[0]);
  }

  static async findByEmail(email: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE email = ?';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [email]);
    
    if (rows.length === 0) {
      return null;
    }

    return this.mapRowToUser(rows[0]);
  }

  static async updatePreferences(userId: number, preferences: Partial<UserPreferences>): Promise<User> {
    const currentUser = await this.findById(userId);
    const updatedPreferences = { ...currentUser.preferences, ...preferences };

    // Encrypt updated preferences
    const encryptedPreferences = EncryptionUtils.encryptJSON(updatedPreferences);

    const query = 'UPDATE users SET preferences = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
    await pool.execute(query, [encryptedPreferences, userId]);

    return this.findById(userId);
  }

  static async delete(id: number): Promise<void> {
    const query = 'DELETE FROM users WHERE id = ?';
    const [result] = await pool.execute<ResultSetHeader>(query, [id]);
    
    if (result.affectedRows === 0) {
      throw new Error('User not found');
    }
  }

  private static mapRowToUser(row: RowDataPacket): User {
    try {
      // Decrypt sensitive personal information
      const firstName = EncryptionUtils.decrypt(row.first_name);
      const lastName = EncryptionUtils.decrypt(row.last_name);
      const preferences = EncryptionUtils.decryptJSON<UserPreferences>(row.preferences);

      return {
        id: row.id,
        email: row.email,
        passwordHash: row.password_hash,
        firstName,
        lastName,
        timezone: row.timezone,
        preferences,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      };
    } catch (error) {
      // If decryption fails, it might be legacy unencrypted data
      // In a real migration, you'd handle this more gracefully
      return {
        id: row.id,
        email: row.email,
        passwordHash: row.password_hash,
        firstName: row.first_name,
        lastName: row.last_name,
        timezone: row.timezone,
        preferences: typeof row.preferences === 'string' ? JSON.parse(row.preferences) : row.preferences,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      };
    }
  }
}