/**
 * Tests for peer dependency validation functionality
 */

import { validateNodeVersion, getCurrentNodeVersion } from '../src/utils/peer-dependency-validator';

describe('Peer Dependency Validation', () => {
  describe('validateNodeVersion', () => {
    const originalProcessVersion = process.version;

    afterEach(() => {
      // Restore original process.version
      Object.defineProperty(process, 'version', {
        value: originalProcessVersion,
        writable: true
      });
    });

    test('should pass validation for supported Node.js versions', () => {
      Object.defineProperty(process, 'version', {
        value: 'v18.17.0',
        writable: true
      });

      const result = validateNodeVersion();

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    test('should pass validation for Node.js 18.x', () => {
      Object.defineProperty(process, 'version', {
        value: 'v18.17.0',
        writable: true
      });

      const result = validateNodeVersion();

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    test('should pass validation for Node.js 20.x', () => {
      Object.defineProperty(process, 'version', {
        value: 'v20.10.0',
        writable: true
      });

      const result = validateNodeVersion();

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    test('should fail validation for unsupported Node.js versions', () => {
      Object.defineProperty(process, 'version', {
        value: 'v16.20.0',
        writable: true
      });

      const result = validateNodeVersion();

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Node.js version v16.20.0 is not supported');
      expect(result.error).toContain('requires Node.js >= 18.0.0');
      expect(result.error).toContain('upgrade your Node.js version');
    });

    test('should return current Node.js version', () => {
      const version = getCurrentNodeVersion();
      expect(version).toMatch(/^v\d+\.\d+\.\d+/);
      expect(version).toBe(process.version);
    });

    test('should provide helpful upgrade instructions', () => {
      Object.defineProperty(process, 'version', {
        value: 'v14.21.0',
        writable: true
      });

      const result = validateNodeVersion();

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('nodejs.org');
      expect(result.error).toContain('version manager');
      expect(result.error).toContain('nvm');
      expect(result.error).toContain('LTS');
    });
  });

  describe('Error message formatting', () => {
    test('should format error messages with proper structure', () => {
      Object.defineProperty(process, 'version', {
        value: 'v14.0.0',
        writable: true
      });

      const result = validateNodeVersion();

      expect(result.error).toContain('❌');
      expect(result.error).toContain('📋');
      expect(result.error).toContain('💡');
    });
  });

  describe('Current environment validation', () => {
    test('should validate current Node.js version (integration test)', () => {
      // This tests the actual current environment
      const result = validateNodeVersion();
      const currentVersion = getCurrentNodeVersion();
      
      // The current version should match process.version
      expect(currentVersion).toBe(process.version);
      
      // Check if current version is supported (Node.js >= 18)
      const majorVersion = parseInt(process.version.replace('v', '').split('.')[0]);
      if (majorVersion >= 18) {
        expect(result.isValid).toBe(true);
      } else {
        expect(result.isValid).toBe(false);
        expect(result.error).toBeDefined();
      }
    });
  });
});