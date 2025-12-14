import { pool } from '../config/database';
import { MoodEntry, CreateMoodEntryRequest, UpdateMoodEntryRequest } from './types';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { EncryptionUtils } from '../utils/encryption';

export class MoodEntryModel {
  static async create(userId: number, entryData: CreateMoodEntryRequest): Promise<MoodEntry> {
    const query = `
      INSERT INTO mood_entries (user_id, entry_date, mood_score, notes, factors)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        mood_score = VALUES(mood_score),
        notes = VALUES(notes),
        factors = VALUES(factors),
        updated_at = CURRENT_TIMESTAMP
    `;

    // Encrypt sensitive notes if present
    const encryptedNotes = entryData.notes ? EncryptionUtils.encrypt(entryData.notes) : null;
    const factors = entryData.factors ? JSON.stringify(entryData.factors) : null;

    const [result] = await pool.execute<ResultSetHeader>(query, [
      userId,
      entryData.date,
      entryData.moodScore,
      encryptedNotes,
      factors
    ]);

    // Get the entry (either newly created or updated)
    return this.findByUserAndDate(userId, entryData.date);
  }

  static async findById(id: number): Promise<MoodEntry> {
    const query = 'SELECT * FROM mood_entries WHERE id = ?';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [id]);
    
    if (rows.length === 0) {
      throw new Error('Mood entry not found');
    }

    return this.mapRowToMoodEntry(rows[0]);
  }

  static async findByUserAndDate(userId: number, date: string): Promise<MoodEntry> {
    const query = 'SELECT * FROM mood_entries WHERE user_id = ? AND entry_date = ?';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId, date]);
    
    if (rows.length === 0) {
      throw new Error('Mood entry not found');
    }

    return this.mapRowToMoodEntry(rows[0]);
  }

  static async findByUser(userId: number, limit?: number, offset?: number): Promise<MoodEntry[]> {
    let query = 'SELECT * FROM mood_entries WHERE user_id = ? ORDER BY entry_date DESC';
    const params: any[] = [userId];

    if (limit) {
      query += ' LIMIT ?';
      params.push(limit);
      
      if (offset) {
        query += ' OFFSET ?';
        params.push(offset);
      }
    }

    const [rows] = await pool.execute<RowDataPacket[]>(query, params);
    return rows.map(row => this.mapRowToMoodEntry(row));
  }

  static async findByUserInDateRange(userId: number, startDate: string, endDate: string): Promise<MoodEntry[]> {
    const query = `
      SELECT * FROM mood_entries 
      WHERE user_id = ? AND entry_date BETWEEN ? AND ? 
      ORDER BY entry_date ASC
    `;
    
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId, startDate, endDate]);
    return rows.map(row => this.mapRowToMoodEntry(row));
  }

  static async update(id: number, updateData: UpdateMoodEntryRequest): Promise<MoodEntry> {
    const setParts: string[] = [];
    const params: any[] = [];

    if (updateData.moodScore !== undefined) {
      setParts.push('mood_score = ?');
      params.push(updateData.moodScore);
    }

    if (updateData.notes !== undefined) {
      setParts.push('notes = ?');
      // Encrypt notes if present
      params.push(updateData.notes ? EncryptionUtils.encrypt(updateData.notes) : null);
    }

    if (updateData.factors !== undefined) {
      setParts.push('factors = ?');
      params.push(updateData.factors ? JSON.stringify(updateData.factors) : null);
    }

    if (setParts.length === 0) {
      throw new Error('No fields to update');
    }

    setParts.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    const query = `UPDATE mood_entries SET ${setParts.join(', ')} WHERE id = ?`;
    const [result] = await pool.execute<ResultSetHeader>(query, params);

    if (result.affectedRows === 0) {
      throw new Error('Mood entry not found');
    }

    return this.findById(id);
  }

  static async delete(id: number): Promise<void> {
    const query = 'DELETE FROM mood_entries WHERE id = ?';
    const [result] = await pool.execute<ResultSetHeader>(query, [id]);
    
    if (result.affectedRows === 0) {
      throw new Error('Mood entry not found');
    }
  }

  static async getAverageForUser(userId: number, days?: number): Promise<number> {
    let query = 'SELECT AVG(mood_score) as average FROM mood_entries WHERE user_id = ?';
    const params: any[] = [userId];

    if (days) {
      query += ' AND entry_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)';
      params.push(days);
    }

    const [rows] = await pool.execute<RowDataPacket[]>(query, params);
    return rows[0]?.average || 0;
  }

  private static mapRowToMoodEntry(row: RowDataPacket): MoodEntry {
    try {
      // Decrypt notes if present
      const notes = row.notes ? EncryptionUtils.decrypt(row.notes) : null;

      return {
        id: row.id,
        userId: row.user_id,
        date: row.entry_date,
        moodScore: row.mood_score,
        notes: notes || undefined,
        factors: row.factors ? JSON.parse(row.factors) : undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      };
    } catch (error) {
      // If decryption fails, it might be legacy unencrypted data
      return {
        id: row.id,
        userId: row.user_id,
        date: row.entry_date,
        moodScore: row.mood_score,
        notes: row.notes || undefined,
        factors: row.factors ? JSON.parse(row.factors) : undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      };
    }
  }
}