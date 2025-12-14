import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'mental_wellbeing_dashboard',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

// Create connection pool
export const pool = mysql.createPool(dbConfig);

// Test database connection
export async function testConnection(): Promise<boolean> {
  try {
    if (process.env.MOCK_MODE === 'true') {
      console.log('Running in mock mode - skipping database connection');
      return true;
    }
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log('Database connection successful');
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

// Initialize database schema
export async function initializeDatabase(): Promise<void> {
  try {
    if (process.env.MOCK_MODE === 'true') {
      console.log('Running in mock mode - skipping database initialization');
      return;
    }
    // Create database if it doesn't exist
    const tempConnection = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
    });

    await tempConnection.execute(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``);
    await tempConnection.end();

    // Create tables
    await createTables();
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
}

async function createTables(): Promise<void> {
  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INT PRIMARY KEY AUTO_INCREMENT,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      first_name VARCHAR(100) NOT NULL,
      last_name VARCHAR(100) NOT NULL,
      timezone VARCHAR(50) DEFAULT 'UTC',
      preferences JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `;

  const createMoodEntriesTable = `
    CREATE TABLE IF NOT EXISTS mood_entries (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      entry_date DATE NOT NULL,
      mood_score TINYINT NOT NULL CHECK (mood_score >= 1 AND mood_score <= 10),
      notes TEXT,
      factors JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE KEY unique_user_date (user_id, entry_date)
    )
  `;

  const createScreentimeEntriesTable = `
    CREATE TABLE IF NOT EXISTS screentime_entries (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      entry_date DATE NOT NULL,
      total_minutes INT NOT NULL CHECK (total_minutes >= 0 AND total_minutes <= 1440),
      platform_breakdown JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE KEY unique_user_date (user_id, entry_date)
    )
  `;

  const createInsightsTable = `
    CREATE TABLE IF NOT EXISTS insights (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      insight_type ENUM('pattern', 'correlation', 'trend') NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      severity ENUM('info', 'warning', 'critical') NOT NULL,
      data_support TEXT,
      generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `;

  const createRecommendationsTable = `
    CREATE TABLE IF NOT EXISTS recommendations (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      category ENUM('usage_reduction', 'timing', 'behavior_change') NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      target_metric VARCHAR(100),
      expected_impact TEXT,
      priority TINYINT DEFAULT 1,
      generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `;

  await pool.execute(createUsersTable);
  await pool.execute(createMoodEntriesTable);
  await pool.execute(createScreentimeEntriesTable);
  await pool.execute(createInsightsTable);
  await pool.execute(createRecommendationsTable);
}