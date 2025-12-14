import { pool } from '../config/database';
import { EncryptionUtils } from '../utils/encryption';
import { User, MoodEntry, ScreenTimeEntry, Insight, Recommendation } from '../models/types';

export interface ExportOptions {
  format: 'json' | 'csv';
  includePersonalInfo: boolean;
  dateRange?: {
    startDate: string;
    endDate: string;
  };
  dataTypes: ('mood' | 'screentime' | 'insights' | 'recommendations')[];
  encrypt: boolean;
}

export interface ExportMetadata {
  exportId: string;
  userId: number;
  timestamp: string;
  format: string;
  dataTypes: string[];
  recordCounts: {
    moodEntries: number;
    screenTimeEntries: number;
    insights: number;
    recommendations: number;
  };
  encrypted: boolean;
}

export interface ExportResult {
  success: boolean;
  exportId: string;
  data?: string;
  metadata?: ExportMetadata;
  error?: string;
}

export class DataExportError extends Error {
  constructor(message: string, public statusCode: number = 500) {
    super(message);
    this.name = 'DataExportError';
  }
}

export class DataExportService {
  /**
   * Export user data in specified format
   */
  static async exportUserData(userId: number, options: ExportOptions): Promise<ExportResult> {
    try {
      // Validate options
      this.validateExportOptions(options);

      // Fetch user data based on options
      const userData = await this.fetchUserDataForExport(userId, options);
      
      // Generate export ID
      const exportId = `export_${userId}_${Date.now()}`;
      
      // Format data according to specified format
      let formattedData: string;
      if (options.format === 'json') {
        formattedData = this.formatAsJSON(userData, options);
      } else {
        formattedData = this.formatAsCSV(userData, options);
      }

      // Encrypt data if requested
      if (options.encrypt) {
        formattedData = EncryptionUtils.encrypt(formattedData);
      }

      // Create metadata
      const metadata: ExportMetadata = {
        exportId,
        userId,
        timestamp: new Date().toISOString(),
        format: options.format,
        dataTypes: options.dataTypes,
        recordCounts: {
          moodEntries: userData.moodEntries.length,
          screenTimeEntries: userData.screenTimeEntries.length,
          insights: userData.insights.length,
          recommendations: userData.recommendations.length
        },
        encrypted: options.encrypt
      };

      return {
        success: true,
        exportId,
        data: formattedData,
        metadata
      };
    } catch (error) {
      return {
        success: false,
        exportId: '',
        error: error instanceof Error ? error.message : 'Unknown export error'
      };
    }
  }

  /**
   * Create anonymized export (removes personal identifiers)
   */
  static async exportAnonymizedData(userId: number, options: Omit<ExportOptions, 'includePersonalInfo'>): Promise<ExportResult> {
    const anonymizedOptions: ExportOptions = {
      ...options,
      includePersonalInfo: false
    };

    return this.exportUserData(userId, anonymizedOptions);
  }

  /**
   * Export data for research purposes (heavily anonymized)
   */
  static async exportForResearch(userId: number): Promise<ExportResult> {
    const researchOptions: ExportOptions = {
      format: 'json',
      includePersonalInfo: false,
      dataTypes: ['mood', 'screentime'],
      encrypt: true
    };

    const result = await this.exportUserData(userId, researchOptions);
    
    if (result.success && result.data) {
      // Further anonymize by removing exact timestamps and adding noise
      const data = JSON.parse(researchOptions.encrypt ? EncryptionUtils.decrypt(result.data) : result.data);
      const anonymizedData = this.anonymizeForResearch(data);
      
      result.data = researchOptions.encrypt ? 
        EncryptionUtils.encrypt(JSON.stringify(anonymizedData)) : 
        JSON.stringify(anonymizedData);
    }

    return result;
  }

  /**
   * Validate export options
   */
  private static validateExportOptions(options: ExportOptions): void {
    if (!['json', 'csv'].includes(options.format)) {
      throw new DataExportError('Invalid export format. Must be json or csv');
    }

    if (!options.dataTypes || options.dataTypes.length === 0) {
      throw new DataExportError('At least one data type must be specified');
    }

    const validDataTypes = ['mood', 'screentime', 'insights', 'recommendations'];
    const invalidTypes = options.dataTypes.filter(type => !validDataTypes.includes(type));
    if (invalidTypes.length > 0) {
      throw new DataExportError(`Invalid data types: ${invalidTypes.join(', ')}`);
    }

    if (options.dateRange) {
      const startDate = new Date(options.dateRange.startDate);
      const endDate = new Date(options.dateRange.endDate);
      
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        throw new DataExportError('Invalid date range format');
      }
      
      if (startDate > endDate) {
        throw new DataExportError('Start date must be before end date');
      }
    }
  }

  /**
   * Fetch user data for export
   */
  private static async fetchUserDataForExport(userId: number, options: ExportOptions) {
    const connection = await pool.getConnection();
    
    try {
      const result = {
        user: null as User | null,
        moodEntries: [] as MoodEntry[],
        screenTimeEntries: [] as ScreenTimeEntry[],
        insights: [] as Insight[],
        recommendations: [] as Recommendation[]
      };

      // Fetch user info if requested
      if (options.includePersonalInfo) {
        const [userRows] = await connection.execute(
          'SELECT id, email, first_name, last_name, timezone, preferences, created_at FROM users WHERE id = ?',
          [userId]
        );
        result.user = (userRows as any[])[0] || null;
      }

      // Build date filter
      let dateFilter = '';
      let dateParams: any[] = [];
      if (options.dateRange) {
        dateFilter = ' AND entry_date BETWEEN ? AND ?';
        dateParams = [options.dateRange.startDate, options.dateRange.endDate];
      }

      // Fetch mood entries
      if (options.dataTypes.includes('mood')) {
        const [moodRows] = await connection.execute(
          `SELECT * FROM mood_entries WHERE user_id = ?${dateFilter} ORDER BY entry_date DESC`,
          [userId, ...dateParams]
        );
        result.moodEntries = moodRows as MoodEntry[];
      }

      // Fetch screen time entries
      if (options.dataTypes.includes('screentime')) {
        const [screenTimeRows] = await connection.execute(
          `SELECT * FROM screentime_entries WHERE user_id = ?${dateFilter} ORDER BY entry_date DESC`,
          [userId, ...dateParams]
        );
        result.screenTimeEntries = screenTimeRows as ScreenTimeEntry[];
      }

      // Fetch insights
      if (options.dataTypes.includes('insights')) {
        let insightDateFilter = '';
        let insightParams: any[] = [];
        if (options.dateRange) {
          insightDateFilter = ' AND DATE(generated_at) BETWEEN ? AND ?';
          insightParams = [options.dateRange.startDate, options.dateRange.endDate];
        }
        
        const [insightRows] = await connection.execute(
          `SELECT * FROM insights WHERE user_id = ?${insightDateFilter} ORDER BY generated_at DESC`,
          [userId, ...insightParams]
        );
        result.insights = insightRows as Insight[];
      }

      // Fetch recommendations
      if (options.dataTypes.includes('recommendations')) {
        let recommendationDateFilter = '';
        let recommendationParams: any[] = [];
        if (options.dateRange) {
          recommendationDateFilter = ' AND DATE(generated_at) BETWEEN ? AND ?';
          recommendationParams = [options.dateRange.startDate, options.dateRange.endDate];
        }
        
        const [recommendationRows] = await connection.execute(
          `SELECT * FROM recommendations WHERE user_id = ?${recommendationDateFilter} ORDER BY generated_at DESC`,
          [userId, ...recommendationParams]
        );
        result.recommendations = recommendationRows as Recommendation[];
      }

      return result;
    } finally {
      connection.release();
    }
  }

  /**
   * Format data as JSON
   */
  private static formatAsJSON(userData: any, options: ExportOptions): string {
    const exportData: any = {
      exportMetadata: {
        timestamp: new Date().toISOString(),
        format: 'json',
        dataTypes: options.dataTypes,
        includePersonalInfo: options.includePersonalInfo
      }
    };

    if (options.includePersonalInfo && userData.user) {
      exportData.user = {
        id: userData.user.id,
        email: userData.user.email,
        firstName: userData.user.first_name,
        lastName: userData.user.last_name,
        timezone: userData.user.timezone,
        preferences: userData.user.preferences,
        createdAt: userData.user.created_at
      };
    }

    if (options.dataTypes.includes('mood')) {
      exportData.moodEntries = userData.moodEntries.map((entry: any) => ({
        date: entry.entry_date,
        moodScore: entry.mood_score,
        notes: entry.notes,
        factors: entry.factors,
        createdAt: entry.created_at,
        updatedAt: entry.updated_at
      }));
    }

    if (options.dataTypes.includes('screentime')) {
      exportData.screenTimeEntries = userData.screenTimeEntries.map((entry: any) => ({
        date: entry.entry_date,
        totalMinutes: entry.total_minutes,
        platformBreakdown: entry.platform_breakdown,
        createdAt: entry.created_at,
        updatedAt: entry.updated_at
      }));
    }

    if (options.dataTypes.includes('insights')) {
      exportData.insights = userData.insights.map((insight: any) => ({
        type: insight.insight_type,
        title: insight.title,
        description: insight.description,
        severity: insight.severity,
        dataSupport: insight.data_support,
        generatedAt: insight.generated_at
      }));
    }

    if (options.dataTypes.includes('recommendations')) {
      exportData.recommendations = userData.recommendations.map((rec: any) => ({
        category: rec.category,
        title: rec.title,
        description: rec.description,
        targetMetric: rec.target_metric,
        expectedImpact: rec.expected_impact,
        priority: rec.priority,
        generatedAt: rec.generated_at
      }));
    }

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Format data as CSV
   */
  private static formatAsCSV(userData: any, options: ExportOptions): string {
    let csvContent = '';

    if (options.dataTypes.includes('mood') && userData.moodEntries.length > 0) {
      csvContent += 'MOOD ENTRIES\n';
      csvContent += 'Date,Mood Score,Notes,Created At,Updated At\n';
      
      userData.moodEntries.forEach((entry: any) => {
        const notes = (entry.notes || '').replace(/"/g, '""');
        csvContent += `"${entry.entry_date}",${entry.mood_score},"${notes}","${entry.created_at}","${entry.updated_at}"\n`;
      });
      csvContent += '\n';
    }

    if (options.dataTypes.includes('screentime') && userData.screenTimeEntries.length > 0) {
      csvContent += 'SCREEN TIME ENTRIES\n';
      csvContent += 'Date,Total Minutes,Platform Breakdown,Created At,Updated At\n';
      
      userData.screenTimeEntries.forEach((entry: any) => {
        const platforms = entry.platform_breakdown ? JSON.stringify(entry.platform_breakdown).replace(/"/g, '""') : '';
        csvContent += `"${entry.entry_date}",${entry.total_minutes},"${platforms}","${entry.created_at}","${entry.updated_at}"\n`;
      });
      csvContent += '\n';
    }

    if (options.dataTypes.includes('insights') && userData.insights.length > 0) {
      csvContent += 'INSIGHTS\n';
      csvContent += 'Type,Title,Description,Severity,Data Support,Generated At\n';
      
      userData.insights.forEach((insight: any) => {
        const title = insight.title.replace(/"/g, '""');
        const description = insight.description.replace(/"/g, '""');
        const dataSupport = (insight.data_support || '').replace(/"/g, '""');
        csvContent += `"${insight.insight_type}","${title}","${description}","${insight.severity}","${dataSupport}","${insight.generated_at}"\n`;
      });
      csvContent += '\n';
    }

    if (options.dataTypes.includes('recommendations') && userData.recommendations.length > 0) {
      csvContent += 'RECOMMENDATIONS\n';
      csvContent += 'Category,Title,Description,Target Metric,Expected Impact,Priority,Generated At\n';
      
      userData.recommendations.forEach((rec: any) => {
        const title = rec.title.replace(/"/g, '""');
        const description = rec.description.replace(/"/g, '""');
        const targetMetric = (rec.target_metric || '').replace(/"/g, '""');
        const expectedImpact = (rec.expected_impact || '').replace(/"/g, '""');
        csvContent += `"${rec.category}","${title}","${description}","${targetMetric}","${expectedImpact}",${rec.priority},"${rec.generated_at}"\n`;
      });
    }

    return csvContent;
  }

  /**
   * Anonymize data for research purposes
   */
  private static anonymizeForResearch(data: any): any {
    const anonymized = { ...data };

    // Remove any remaining personal identifiers
    delete anonymized.user;

    // Add noise to mood scores (±0.5 random)
    if (anonymized.moodEntries) {
      anonymized.moodEntries = anonymized.moodEntries.map((entry: any) => ({
        ...entry,
        moodScore: Math.max(1, Math.min(10, entry.moodScore + (Math.random() - 0.5))),
        notes: null, // Remove personal notes
        date: this.fuzzyDate(entry.date) // Fuzzy date to week level
      }));
    }

    // Add noise to screen time (±10% random)
    if (anonymized.screenTimeEntries) {
      anonymized.screenTimeEntries = anonymized.screenTimeEntries.map((entry: any) => ({
        ...entry,
        totalMinutes: Math.max(0, Math.round(entry.totalMinutes * (0.9 + Math.random() * 0.2))),
        platformBreakdown: null, // Remove specific platform data
        date: this.fuzzyDate(entry.date)
      }));
    }

    // Remove insights and recommendations as they might contain personal patterns
    delete anonymized.insights;
    delete anonymized.recommendations;

    return anonymized;
  }

  /**
   * Convert exact date to week-level precision
   */
  private static fuzzyDate(dateString: string): string {
    const date = new Date(dateString);
    const startOfWeek = new Date(date);
    startOfWeek.setDate(date.getDate() - date.getDay());
    return startOfWeek.toISOString().split('T')[0];
  }
}