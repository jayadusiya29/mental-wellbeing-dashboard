import { CreateMoodEntryRequest, CreateScreenTimeRequest, CreateUserRequest } from '../models/types';

export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class ValidationUtils {
  static validateEmail(email: string): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new ValidationError('Invalid email format', 'email');
    }
  }

  static validatePassword(password: string): void {
    if (password.length < 8) {
      throw new ValidationError('Password must be at least 8 characters long', 'password');
    }
    
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      throw new ValidationError('Password must contain at least one uppercase letter, one lowercase letter, and one number', 'password');
    }
  }

  static validateMoodScore(score: number): void {
    if (!Number.isInteger(score) || score < 1 || score > 10) {
      throw new ValidationError('Mood score must be an integer between 1 and 10', 'moodScore');
    }
  }

  static validateScreenTime(minutes: number): void {
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) {
      throw new ValidationError('Screen time must be between 0 and 1440 minutes (24 hours)', 'totalMinutes');
    }
  }

  static validateDate(dateString: string): void {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      throw new ValidationError('Invalid date format', 'date');
    }
    
    // Don't allow future dates
    const today = new Date();
    today.setHours(23, 59, 59, 999); // End of today
    if (date > today) {
      throw new ValidationError('Date cannot be in the future', 'date');
    }
  }

  static validateUserRegistration(userData: CreateUserRequest): void {
    if (!userData.email) {
      throw new ValidationError('Email is required', 'email');
    }
    this.validateEmail(userData.email);

    if (!userData.password) {
      throw new ValidationError('Password is required', 'password');
    }
    this.validatePassword(userData.password);

    if (!userData.firstName || userData.firstName.trim().length === 0) {
      throw new ValidationError('First name is required', 'firstName');
    }

    if (!userData.lastName || userData.lastName.trim().length === 0) {
      throw new ValidationError('Last name is required', 'lastName');
    }

    if (userData.firstName.length > 100) {
      throw new ValidationError('First name must be less than 100 characters', 'firstName');
    }

    if (userData.lastName.length > 100) {
      throw new ValidationError('Last name must be less than 100 characters', 'lastName');
    }
  }

  static validateMoodEntry(entryData: CreateMoodEntryRequest): void {
    if (!entryData.date) {
      throw new ValidationError('Date is required', 'date');
    }
    this.validateDate(entryData.date);

    if (entryData.moodScore === undefined || entryData.moodScore === null) {
      throw new ValidationError('Mood score is required', 'moodScore');
    }
    this.validateMoodScore(entryData.moodScore);

    if (entryData.notes && entryData.notes.length > 1000) {
      throw new ValidationError('Notes must be less than 1000 characters', 'notes');
    }

    if (entryData.factors && entryData.factors.length > 10) {
      throw new ValidationError('Maximum 10 factors allowed', 'factors');
    }
  }

  static validateScreenTimeEntry(entryData: CreateScreenTimeRequest): void {
    if (!entryData.date) {
      throw new ValidationError('Date is required', 'date');
    }
    this.validateDate(entryData.date);

    if (entryData.totalMinutes === undefined || entryData.totalMinutes === null) {
      throw new ValidationError('Total minutes is required', 'totalMinutes');
    }
    this.validateScreenTime(entryData.totalMinutes);

    if (entryData.platformBreakdown) {
      let totalBreakdownMinutes = 0;
      
      for (const platform of entryData.platformBreakdown) {
        if (!platform.platform || platform.platform.trim().length === 0) {
          throw new ValidationError('Platform name is required', 'platformBreakdown');
        }
        
        if (platform.minutes < 0) {
          throw new ValidationError('Platform minutes cannot be negative', 'platformBreakdown');
        }
        
        if (platform.sessions < 0) {
          throw new ValidationError('Platform sessions cannot be negative', 'platformBreakdown');
        }
        
        totalBreakdownMinutes += platform.minutes;
      }

      // Allow some tolerance for rounding differences
      if (Math.abs(totalBreakdownMinutes - entryData.totalMinutes) > 5) {
        throw new ValidationError('Platform breakdown total does not match total minutes', 'platformBreakdown');
      }
    }
  }

  static sanitizeString(input: string): string {
    return input.trim().replace(/\s+/g, ' ');
  }

  static isValidTimezone(timezone: string): boolean {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: timezone });
      return true;
    } catch {
      return false;
    }
  }
}