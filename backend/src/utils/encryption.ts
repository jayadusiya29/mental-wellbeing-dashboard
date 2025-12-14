import crypto from 'crypto';
import { promisify } from 'util';

export class EncryptionError extends Error {
  constructor(message: string, public statusCode: number = 500) {
    super(message);
    this.name = 'EncryptionError';
  }
}

export class EncryptionUtils {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly KEY_LENGTH = 32; // 256 bits
  private static readonly IV_LENGTH = 16; // 128 bits
  private static readonly TAG_LENGTH = 16; // 128 bits
  private static readonly SALT_LENGTH = 32; // 256 bits

  /**
   * Get encryption key from environment or generate one
   */
  private static getEncryptionKey(): Buffer {
    const key = process.env.ENCRYPTION_KEY;
    if (!key) {
      throw new EncryptionError('ENCRYPTION_KEY environment variable not set');
    }
    
    if (key.length !== 64) { // 32 bytes = 64 hex characters
      throw new EncryptionError('ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
    }
    
    return Buffer.from(key, 'hex');
  }

  /**
   * Generate a secure encryption key
   */
  static generateEncryptionKey(): string {
    return crypto.randomBytes(this.KEY_LENGTH).toString('hex');
  }

  /**
   * Encrypt sensitive data
   */
  static encrypt(plaintext: string): string {
    try {
      const key = this.getEncryptionKey();
      const iv = crypto.randomBytes(this.IV_LENGTH);
      
      const cipher = crypto.createCipheriv(this.ALGORITHM, key, iv);
      cipher.setAAD(Buffer.from('mental-wellbeing-dashboard', 'utf8'));
      
      let encrypted = cipher.update(plaintext, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const tag = cipher.getAuthTag();
      
      // Combine IV, tag, and encrypted data
      const combined = Buffer.concat([
        iv,
        tag,
        Buffer.from(encrypted, 'hex')
      ]);
      
      return combined.toString('base64');
    } catch (error) {
      throw new EncryptionError('Failed to encrypt data');
    }
  }

  /**
   * Decrypt sensitive data
   */
  static decrypt(encryptedData: string): string {
    try {
      const key = this.getEncryptionKey();
      const combined = Buffer.from(encryptedData, 'base64');
      
      // Extract IV, tag, and encrypted data
      const iv = combined.subarray(0, this.IV_LENGTH);
      const tag = combined.subarray(this.IV_LENGTH, this.IV_LENGTH + this.TAG_LENGTH);
      const encrypted = combined.subarray(this.IV_LENGTH + this.TAG_LENGTH);
      
      const decipher = crypto.createDecipheriv(this.ALGORITHM, key, iv);
      decipher.setAuthTag(tag);
      decipher.setAAD(Buffer.from('mental-wellbeing-dashboard', 'utf8'));
      
      let decrypted = decipher.update(encrypted, undefined, 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      throw new EncryptionError('Failed to decrypt data');
    }
  }

  /**
   * Hash sensitive data for storage (one-way)
   */
  static hash(data: string, salt?: string): { hash: string; salt: string } {
    try {
      const actualSalt = salt || crypto.randomBytes(this.SALT_LENGTH).toString('hex');
      const hash = crypto.pbkdf2Sync(data, actualSalt, 100000, 64, 'sha512').toString('hex');
      
      return { hash, salt: actualSalt };
    } catch (error) {
      throw new EncryptionError('Failed to hash data');
    }
  }

  /**
   * Verify hashed data
   */
  static verifyHash(data: string, hash: string, salt: string): boolean {
    try {
      const { hash: computedHash } = this.hash(data, salt);
      return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(computedHash, 'hex'));
    } catch (error) {
      return false;
    }
  }

  /**
   * Encrypt JSON data
   */
  static encryptJSON(data: any): string {
    return this.encrypt(JSON.stringify(data));
  }

  /**
   * Decrypt JSON data
   */
  static decryptJSON<T>(encryptedData: string): T {
    const decrypted = this.decrypt(encryptedData);
    return JSON.parse(decrypted);
  }

  /**
   * Generate secure random token
   */
  static generateSecureToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Create HMAC signature for data integrity
   */
  static createSignature(data: string): string {
    try {
      const key = this.getEncryptionKey();
      return crypto.createHmac('sha256', key).update(data).digest('hex');
    } catch (error) {
      throw new EncryptionError('Failed to create signature');
    }
  }

  /**
   * Verify HMAC signature
   */
  static verifySignature(data: string, signature: string): boolean {
    try {
      const expectedSignature = this.createSignature(data);
      return crypto.timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expectedSignature, 'hex'));
    } catch (error) {
      return false;
    }
  }

  /**
   * Encrypt file data
   */
  static encryptFile(fileBuffer: Buffer): Buffer {
    try {
      const key = this.getEncryptionKey();
      const iv = crypto.randomBytes(this.IV_LENGTH);
      
      const cipher = crypto.createCipheriv(this.ALGORITHM, key, iv);
      
      const encrypted = Buffer.concat([
        cipher.update(fileBuffer),
        cipher.final()
      ]);
      
      const tag = cipher.getAuthTag();
      
      // Combine IV, tag, and encrypted data
      return Buffer.concat([iv, tag, encrypted]);
    } catch (error) {
      throw new EncryptionError('Failed to encrypt file');
    }
  }

  /**
   * Decrypt file data
   */
  static decryptFile(encryptedBuffer: Buffer): Buffer {
    try {
      const key = this.getEncryptionKey();
      
      // Extract IV, tag, and encrypted data
      const iv = encryptedBuffer.subarray(0, this.IV_LENGTH);
      const tag = encryptedBuffer.subarray(this.IV_LENGTH, this.IV_LENGTH + this.TAG_LENGTH);
      const encrypted = encryptedBuffer.subarray(this.IV_LENGTH + this.TAG_LENGTH);
      
      const decipher = crypto.createDecipheriv(this.ALGORITHM, key, iv);
      decipher.setAuthTag(tag);
      
      return Buffer.concat([
        decipher.update(encrypted),
        decipher.final()
      ]);
    } catch (error) {
      throw new EncryptionError('Failed to decrypt file');
    }
  }
}