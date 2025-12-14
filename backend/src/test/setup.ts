// Set test environment
process.env.NODE_ENV = 'test';

// Mock console.log to reduce test output noise
global.console = {
  ...console,
  log: jest.fn(),
};