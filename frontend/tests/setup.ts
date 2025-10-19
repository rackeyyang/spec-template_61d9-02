import '@testing-library/jest-dom';
import { beforeAll, afterEach } from '@jest/globals';
import { cleanup } from '@testing-library/react';

// Setup global test environment
beforeAll(() => {
  // Mock environment variables
  process.env.VITE_API_URL = 'http://localhost:3001/api';
  
  // Mock IntersectionObserver
  global.IntersectionObserver = class IntersectionObserver {
    constructor() {}
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  // Mock ResizeObserver
  global.ResizeObserver = class ResizeObserver {
    constructor() {}
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  // Mock matchMedia
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  });
});

// Cleanup after each test
afterEach(() => {
  cleanup();
});