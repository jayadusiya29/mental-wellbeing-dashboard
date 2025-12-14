import { pool } from '../config/database';
import { Recommendation } from './types';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface CreateRecommendationRequest {
  category: 'usage_reduction' | 'timing' | 'behavior_change';
  title: string;
  description: string;
  targetMetric: string;
  expectedImpact: string;
  priority: number;
}

export class RecommendationModel {
  static async create(userId: number, recommendationData: CreateRecommendationRequest): Promise<Recommendation> {
    const query = `
      INSERT INTO recommendations (user_id, category, title, description, target_metric, expected_impact, priority)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.execute<ResultSetHeader>(query, [
      userId,
      recommendationData.category,
      recommendationData.title,
      recommendationData.description,
      recommendationData.targetMetric,
      recommendationData.expectedImpact,
      recommendationData.priority
    ]);

    return this.findById(result.insertId);
  }

  static async findById(id: number): Promise<Recommendation> {
    const query = 'SELECT * FROM recommendations WHERE id = ?';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [id]);
    
    if (rows.length === 0) {
      throw new Error('Recommendation not found');
    }

    return this.mapRowToRecommendation(rows[0]);
  }

  static async findByUser(userId: number, limit?: number, offset?: number): Promise<Recommendation[]> {
    let query = 'SELECT * FROM recommendations WHERE user_id = ? ORDER BY priority DESC, generated_at DESC';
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
    return rows.map(row => this.mapRowToRecommendation(row));
  }

  static async findByUserAndCategory(userId: number, category: 'usage_reduction' | 'timing' | 'behavior_change'): Promise<Recommendation[]> {
    const query = 'SELECT * FROM recommendations WHERE user_id = ? AND category = ? ORDER BY priority DESC, generated_at DESC';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId, category]);
    return rows.map(row => this.mapRowToRecommendation(row));
  }

  static async findTopPriority(userId: number, limit: number = 5): Promise<Recommendation[]> {
    const query = `
      SELECT * FROM recommendations 
      WHERE user_id = ? 
      ORDER BY priority DESC, generated_at DESC 
      LIMIT ?
    `;
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId, limit]);
    return rows.map(row => this.mapRowToRecommendation(row));
  }

  static async updatePriority(id: number, priority: number): Promise<Recommendation> {
    const query = 'UPDATE recommendations SET priority = ? WHERE id = ?';
    const [result] = await pool.execute<ResultSetHeader>(query, [priority, id]);

    if (result.affectedRows === 0) {
      throw new Error('Recommendation not found');
    }

    return this.findById(id);
  }

  static async delete(id: number): Promise<void> {
    const query = 'DELETE FROM recommendations WHERE id = ?';
    const [result] = await pool.execute<ResultSetHeader>(query, [id]);
    
    if (result.affectedRows === 0) {
      throw new Error('Recommendation not found');
    }
  }

  static async deleteOldRecommendations(userId: number, daysOld: number): Promise<number> {
    const query = `
      DELETE FROM recommendations 
      WHERE user_id = ? AND generated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
    `;
    const [result] = await pool.execute<ResultSetHeader>(query, [userId, daysOld]);
    return result.affectedRows;
  }

  static async getCategoryCounts(userId: number): Promise<{ [key: string]: number }> {
    const query = `
      SELECT 
        category,
        COUNT(*) as count
      FROM recommendations 
      WHERE user_id = ? 
      GROUP BY category
    `;
    
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId]);
    
    const counts: { [key: string]: number } = {};
    rows.forEach(row => {
      counts[row.category] = row.count;
    });
    
    return counts;
  }

  static async getAveragePriority(userId: number): Promise<number> {
    const query = 'SELECT AVG(priority) as average FROM recommendations WHERE user_id = ?';
    const [rows] = await pool.execute<RowDataPacket[]>(query, [userId]);
    return rows[0]?.average || 0;
  }

  private static mapRowToRecommendation(row: RowDataPacket): Recommendation {
    return {
      id: row.id,
      userId: row.user_id,
      category: row.category,
      title: row.title,
      description: row.description,
      targetMetric: row.target_metric,
      expectedImpact: row.expected_impact,
      priority: row.priority,
      generatedAt: row.generated_at
    };
  }
}