import { EncryptionUtils, EncryptionError } from './encryption';

// Mock environment variable for testing
process.env.ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

describe('EncryptionUtils', () => {
  describe('encrypt and decrypt', () => {
    it('should encrypt and decrypt text correctly', () => {
      const plaintext = 'This is sensitive user data';
      const encrypted = EncryptionUtils.encrypt(plaintext);
      const decrypted = EncryptionUtils.decrypt(encrypted);
      
      expect(decrypted).toBe(plaintext);
      expect(encrypted).not.toBe(plaintext);
    });

    it('should produce different encrypted values for same input', () => {
      const plaintext = 'Same input text';
      const encrypted1 = EncryptionUtils.encrypt(plaintext);
      const encrypted2 = EncryptionUtils.encrypt(plaintext);
      
      expect(encrypted1).not.toBe(encrypted2);
      expect(EncryptionUtils.decrypt(encrypted1)).toBe(plaintext);
      expect(EncryptionUtils.decrypt(encrypted2)).toBe(plaintext);
    });

    it('should handle empty strings', () => {
      const plaintext = '';
      const encrypted = EncryptionUtils.encrypt(plaintext);
      const decrypted = EncryptionUtils.decrypt(encrypted);
      
      expect(decrypted).toBe(plaintext);
    });

    it('should handle unicode characters', () => {
      const plaintext = 'Hello 世界 🌍 émojis';
      const encrypted = EncryptionUtils.encrypt(plaintext);
      const decrypted = EncryptionUtils.decrypt(encrypted);
      
      expect(decrypted).toBe(plaintext);
    });
  });

  describe('encryptJSON and decryptJSON', () => {
    it('should encrypt and decrypt JSON objects correctly', () => {
      const data = {
        name: 'John Doe',
        age: 30,
        preferences: {
          theme: 'dark',
          notifications: true
        }
      };
      
      const encrypted = EncryptionUtils.encryptJSON(data);
      const decrypted = EncryptionUtils.decryptJSON(encrypted);
      
      expect(decrypted).toEqual(data);
    });

    it('should handle arrays', () => {
      const data = ['item1', 'item2', { nested: 'object' }];
      const encrypted = EncryptionUtils.encryptJSON(data);
      const decrypted = EncryptionUtils.decryptJSON(encrypted);
      
      expect(decrypted).toEqual(data);
    });
  });

  describe('hash and verifyHash', () => {
    it('should hash data consistently with same salt', () => {
      const data = 'password123';
      const { hash: hash1, salt } = EncryptionUtils.hash(data);
      const { hash: hash2 } = EncryptionUtils.hash(data, salt);
      
      expect(hash1).toBe(hash2);
    });

    it('should produce different hashes with different salts', () => {
      const data = 'password123';
      const { hash: hash1 } = EncryptionUtils.hash(data);
      const { hash: hash2 } = EncryptionUtils.hash(data);
      
      expect(hash1).not.toBe(hash2);
    });

    it('should verify hash correctly', () => {
      const data = 'password123';
      const { hash, salt } = EncryptionUtils.hash(data);
      
      expect(EncryptionUtils.verifyHash(data, hash, salt)).toBe(true);
      expect(EncryptionUtils.verifyHash('wrongpassword', hash, salt)).toBe(false);
    });
  });

  describe('createSignature and verifySignature', () => {
    it('should create and verify signatures correctly', () => {
      const data = 'Important data to sign';
      const signature = EncryptionUtils.createSignature(data);
      
      expect(EncryptionUtils.verifySignature(data, signature)).toBe(true);
      expect(EncryptionUtils.verifySignature('Modified data', signature)).toBe(false);
    });

    it('should produce consistent signatures for same data', () => {
      const data = 'Consistent data';
      const signature1 = EncryptionUtils.createSignature(data);
      const signature2 = EncryptionUtils.createSignature(data);
      
      expect(signature1).toBe(signature2);
    });
  });

  describe('generateSecureToken', () => {
    it('should generate tokens of correct length', () => {
      const token16 = EncryptionUtils.generateSecureToken(16);
      const token32 = EncryptionUtils.generateSecureToken(32);
      
      expect(token16).toHaveLength(32); // 16 bytes = 32 hex chars
      expect(token32).toHaveLength(64); // 32 bytes = 64 hex chars
    });

    it('should generate different tokens each time', () => {
      const token1 = EncryptionUtils.generateSecureToken();
      const token2 = EncryptionUtils.generateSecureToken();
      
      expect(token1).not.toBe(token2);
    });
  });

  describe('generateEncryptionKey', () => {
    it('should generate valid encryption keys', () => {
      const key = EncryptionUtils.generateEncryptionKey();
      
      expect(key).toHaveLength(64); // 32 bytes = 64 hex chars
      expect(/^[0-9a-f]+$/i.test(key)).toBe(true); // Should be valid hex
    });
  });

  describe('error handling', () => {
    it('should throw error when encryption key is not set', () => {
      const originalKey = process.env.ENCRYPTION_KEY;
      delete process.env.ENCRYPTION_KEY;
      
      expect(() => {
        EncryptionUtils.encrypt('test');
      }).toThrow(EncryptionError);
      
      process.env.ENCRYPTION_KEY = originalKey;
    });

    it('should throw error when encryption key is invalid length', () => {
      const originalKey = process.env.ENCRYPTION_KEY;
      process.env.ENCRYPTION_KEY = 'tooshort';
      
      expect(() => {
        EncryptionUtils.encrypt('test');
      }).toThrow(EncryptionError);
      
      process.env.ENCRYPTION_KEY = originalKey;
    });

    it('should throw error when decrypting invalid data', () => {
      expect(() => {
        EncryptionUtils.decrypt('invalid-encrypted-data');
      }).toThrow(EncryptionError);
    });
  });
});