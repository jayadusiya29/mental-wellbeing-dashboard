import { pool } from '../config/database';
import { ScreenTimeEntry, CreateScreenTimeRequest, UpdateScreenTimeRequest, PlatformUsage } from './types';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export class ScreenTimeEntryModel {
  static async create(userId: number, entryData: CreateScreenTimeRequest): Promise<ScreenTimeEntry> {
    const query = `
      INSERT INTO screentime_entries (user_id, entry_date, total_minutes, platform_breakdown)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        total_minutes = VALUES(total_minutes),
        platform_breakdown = VALUES(platform_breakdown),
        updated_at = CURRENT_TIMESTAMP
    `;

    const platformBreakdown = entryData.platformBreakdown ? JSON.stringify(entryData.platformBreakdown) : null;

    const [result] = await pool.execute<ResultSetHeader>(query, [
      userId,
      entryData.date,
      entryData.totalMinutes,
      platformBreakdown
    ]);

    // Get the entry (either newly created or updated)
    return this.findByUserAndDate(userId, entryData.date);
  }

  static async findById(id: number): Promise<ScreenTimeEntry> {
    const query = 'SELECT * FROM screentime_entries WHERE id = ?';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [id]);
    
    if (rows.length === 0) {
      throw new Error('Screen time entry not found');
    }

    return this.mapRowToScreenTimeEntry(rows[0]);
  }

  static async findByUserAndDate(userId: number, date: string): Promise<ScreenTimeEntry> {
    const query = 'SELECT * FROM screentime_entries WHERE user_id = ? AND entry_date = ?';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId, date]);
    
    if (rows.length === 0) {
      throw new Error('Screen time entry not found');
    }

    return this.mapRowToScreenTimeEntry(rows[0]);
  }

  static async findByUser(userId: number, limit?: number, offset?: number): Promise<ScreenTimeEntry[]> {
    let query = 'SELECT * FROM screentime_entries WHERE user_id = ? ORDER BY entry_date DESC';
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
    return rows.map(row => this.mapRowToScreenTimeEntry(row));
  }

  static async findByUserInDateRange(userId: number, startDate: string, endDate: string): Promise<ScreenTimeEntry[]> {
    const query = `
      SELECT * FROM screentime_entries 
      WHERE user_id = ? AND entry_date BETWEEN ? AND ? 
      ORDER BY entry_date ASC
    `;
    
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId, startDate, endDate]);
    return rows.map(row => this.mapRowToScreenTimeEntry(row));
  }

  static async update(id: number, updateData: UpdateScreenTimeRequest): Promise<ScreenTimeEntry> {
    const setParts: string[] = [];
    const params: any[] = [];

    if (updateData.totalMinutes !== undefined) {
      setParts.push('total_minutes = ?');
      params.push(updateData.totalMinutes);
    }

    if (updateData.platformBreakdown !== undefined) {
      setParts.push('platform_breakdown = ?');
      params.push(updateData.platformBreakdown ? JSON.stringify(updateData.platformBreakdown) : null);
    }

    if (setParts.length === 0) {
      throw new Error('No fields to update');
    }

    setParts.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    const query = `UPDATE screentime_entries SET ${setParts.join(', ')} WHERE id = ?`;
    const [result] = await pool.execute<ResultSetHeader>(query, params);

    if (result.affectedRows === 0) {
      throw new Error('Screen time entry not found');
    }

    return this.findById(id);
  }

  static async delete(id: number): Promise<void> {
    const query = 'DELETE FROM screentime_entries WHERE id = ?';
    const [result] = await pool.execute<ResultSetHeader>(query, [id]);
    
    if (result.affectedRows === 0) {
      throw new Error('Screen time entry not found');
    }
  }

  static async getAverageForUser(userId: number, days?: number): Promise<number> {
    let query = 'SELECT AVG(total_minutes) as average FROM screentime_entries WHERE user_id = ?';
    const params: any[] = [userId];

    if (days) {
      query += ' AND entry_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)';
      params.push(days);
    }

    const [rows] = await pool.execute<RowDataPacket[]>(query, params);
    return rows[0]?.average || 0;
  }

  static async getTotalForUser(userId: number, days?: number): Promise<number> {
    let query = 'SELECT SUM(total_minutes) as total FROM screentime_entries WHERE user_id = ?';
    const params: any[] = [userId];

    if (days) {
      query += ' AND entry_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)';
      params.push(days);
    }

    const [rows] = await pool.execute<RowDataPacket[]>(query, params);
    return rows[0]?.total || 0;
  }

  static async getPlatformBreakdownForUser(userId: number, days?: number): Promise<PlatformUsage[]> {
    let query = 'SELECT platform_breakdown FROM screentime_entries WHERE user_id = ? AND platform_breakdown IS NOT NULL';
    const params: any[] = [userId];

    if (days) {
      query += ' AND entry_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)';
      params.push(days);
    }

    const [rows] = await pool.execute<RowDataPacket[]>(query, params);
    
    // Aggregate platform usage across all entries
    const platformTotals: { [platform: string]: { minutes: number; sessions: number } } = {};
    
    rows.forEach(row => {
      if (row.platform_breakdown) {
        const breakdown: PlatformUsage[] = JSON.parse(row.platform_breakdown);
        breakdown.forEach(platform => {
          if (!platformTotals[platform.platform]) {
            platformTotals[platform.platform] = { minutes: 0, sessions: 0 };
          }
          platformTotals[platform.platform].minutes += platform.minutes;
          platformTotals[platform.platform].sessions += platform.sessions;
        });
      }
    });

    return Object.entries(platformTotals).map(([platform, data]) => ({
      platform,
      minutes: data.minutes,
      sessions: data.sessions
    }));
  }

  private static mapRowToScreenTimeEntry(row: RowDataPacket): ScreenTimeEntry {
    return {
      id: row.id,
      userId: row.user_id,
      date: row.entry_date,
      totalMinutes: row.total_minutes,
      platformBreakdown: row.platform_breakdown ? JSON.parse(row.platform_breakdown) : [],
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}