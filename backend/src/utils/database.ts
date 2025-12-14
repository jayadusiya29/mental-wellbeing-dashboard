import { pool } from '../config/database';
import { RowDataPacket } from 'mysql2';

export class DatabaseError extends Error {
  constructor(message: string, public originalError?: Error) {
    super(message);
    this.name = 'DatabaseError';
  }
}

export class DatabaseUtils {
  /**
   * Execute a query with proper error handling
   */
  static async executeQuery<T extends RowDataPacket[]>(
    query: string, 
    params: any[] = []
  ): Promise<T> {
    try {
      const [rows] = await pool.execute<T>(query, params);
      return rows;
    } catch (error) {
      console.error('Database query error:', error);
      throw new DatabaseError('Database operation failed', error as Error);
    }
  }

  /**
   * Check if a record exists
   */
  static async recordExists(table: string, field: string, value: any): Promise<boolean> {
    try {
      const query = `SELECT 1 FROM ${table} WHERE ${field} = ? LIMIT 1`;
      const [rows] = await pool.execute<RowDataPacket[]>(query, [value]);
      return rows.length > 0;
    } catch (error) {
      console.error('Database existence check error:', error);
      throw new DatabaseError('Database existence check failed', error as Error);
    }
  }

  /**
   * Get the count of records matching criteria
   */
  static async getCount(table: string, whereClause?: string, params: any[] = []): Promise<number> {
    try {
      let query = `SELECT COUNT(*) as count FROM ${table}`;
      if (whereClause) {
        query += ` WHERE ${whereClause}`;
      }
      
      const [rows] = await pool.execute<RowDataPacket[]>(query, params);
      return rows[0]?.count || 0;
    } catch (error) {
      console.error('Database count error:', error);
      throw new DatabaseError('Database count operation failed', error as Error);
    }
  }

  /**
   * Execute multiple queries in a transaction
   */
  static async executeTransaction(queries: Array<{ query: string; params: any[] }>): Promise<any[]> {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      const results = [];
      for (const { query, params } of queries) {
        const [result] = await connection.execute(query, params);
        results.push(result);
      }
      
      await connection.commit();
      return results;
    } catch (error) {
      await connection.rollback();
      console.error('Transaction error:', error);
      throw new DatabaseError('Transaction failed', error as Error);
    } finally {
      connection.release();
    }
  }

  /**
   * Build dynamic WHERE clause from filters
   */
  static buildWhereClause(filters: Record<string, any>): { clause: string; params: any[] } {
    const conditions: string[] = [];
    const params: any[] = [];

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          conditions.push(`${key} IN (${value.map(() => '?').join(', ')})`);
          params.push(...value);
        } else {
          conditions.push(`${key} = ?`);
          params.push(value);
        }
      }
    });

    return {
      clause: conditions.length > 0 ? conditions.join(' AND ') : '',
      params
    };
  }

  /**
   * Build pagination clause
   */
  static buildPaginationClause(page?: number, limit?: number): { clause: string; params: any[] } {
    if (!limit || limit <= 0) {
      return { clause: '', params: [] };
    }

    const offset = page && page > 1 ? (page - 1) * limit : 0;
    return {
      clause: 'LIMIT ? OFFSET ?',
      params: [limit, offset]
    };
  }

  /**
   * Escape table and column names to prevent SQL injection
   */
  static escapeIdentifier(identifier: string): string {
    return '`' + identifier.replace(/`/g, '``') + '`';
  }

  /**
   * Format date for MySQL
   */
  static formatDateForMySQL(date: Date): string {
    return date.toISOString().slice(0, 19).replace('T', ' ');
  }

  /**
   * Parse MySQL date to JavaScript Date
   */
  static parseMySQLDate(mysqlDate: string): Date {
    return new Date(mysqlDate);
  }

  /**
   * Check database connection health
   */
  static async checkHealth(): Promise<{ healthy: boolean; latency?: number; error?: string }> {
    const startTime = Date.now();
    
    try {
      await pool.execute('SELECT 1');
      const latency = Date.now() - startTime;
      return { healthy: true, latency };
    } catch (error) {
      return { 
        healthy: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * Get database statistics
   */
  static async getDatabaseStats(): Promise<Record<string, any>> {
    try {
      const tables = ['users', 'mood_entries', 'screentime_entries', 'insights', 'recommendations'];
      const stats: Record<string, any> = {};

      for (const table of tables) {
        const count = await this.getCount(table);
        stats[table] = { count };
      }

      return stats;
    } catch (error) {
      console.error('Error getting database stats:', error);
      throw new DatabaseError('Failed to get database statistics', error as Error);
    }
  }
}