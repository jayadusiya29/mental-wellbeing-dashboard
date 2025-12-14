import { pool } from '../config/database';
import { Insight } from './types';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface CreateInsightRequest {
  type: 'pattern' | 'correlation' | 'trend';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  dataSupport: string;
}

export class InsightModel {
  static async create(userId: number, insightData: CreateInsightRequest): Promise<Insight> {
    const query = `
      INSERT INTO insights (user_id, insight_type, title, description, severity, data_support)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.execute<ResultSetHeader>(query, [
      userId,
      insightData.type,
      insightData.title,
      insightData.description,
      insightData.severity,
      insightData.dataSupport
    ]);

    return this.findById(result.insertId);
  }

  static async findById(id: number): Promise<Insight> {
    const query = 'SELECT * FROM insights WHERE id = ?';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [id]);
    
    if (rows.length === 0) {
      throw new Error('Insight not found');
    }

    return this.mapRowToInsight(rows[0]);
  }

  static async findByUser(userId: number, limit?: number, offset?: number): Promise<Insight[]> {
    let query = 'SELECT * FROM insights WHERE user_id = ? ORDER BY generated_at DESC';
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
    return rows.map(row => this.mapRowToInsight(row));
  }

  static async findByUserAndType(userId: number, type: 'pattern' | 'correlation' | 'trend'): Promise<Insight[]> {
    const query = 'SELECT * FROM insights WHERE user_id = ? AND insight_type = ? ORDER BY generated_at DESC';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId, type]);
    return rows.map(row => this.mapRowToInsight(row));
  }

  static async findBySeverity(userId: number, severity: 'info' | 'warning' | 'critical'): Promise<Insight[]> {
    const query = 'SELECT * FROM insights WHERE user_id = ? AND severity = ? ORDER BY generated_at DESC';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId, severity]);
    return rows.map(row => this.mapRowToInsight(row));
  }

  static async delete(id: number): Promise<void> {
    const query = 'DELETE FROM insights WHERE id = ?';
    const [result] = await pool.execute<ResultSetHeader>(query, [id]);
    
    if (result.affectedRows === 0) {
      throw new Error('Insight not found');
    }
  }

  static async deleteOldInsights(userId: number, daysOld: number): Promise<number> {
    const query = `
      DELETE FROM insights 
      WHERE user_id = ? AND generated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
    `;
    const [result] = await pool.execute<ResultSetHeader>(query, [userId, daysOld]);
    return result.affectedRows;
  }

  static async getInsightCounts(userId: number): Promise<{ [key: string]: number }> {
    const query = `
      SELECT 
        insight_type,
        severity,
        COUNT(*) as count
      FROM insights 
      WHERE user_id = ? 
      GROUP BY insight_type, severity
    `;
    
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId]);
    
    const counts: { [key: string]: number } = {};
    rows.forEach(row => {
      const key = `${row.insight_type}_${row.severity}`;
      counts[key] = row.count;
    });
    
    return counts;
  }

  private static mapRowToInsight(row: RowDataPacket): Insight {
    return {
      id: row.id,
      userId: row.user_id,
      type: row.insight_type,
      title: row.title,
      description: row.description,
      severity: row.severity,
      dataSupport: row.data_support,
      generatedAt: row.generated_at
    };
  }
}