/**
 * Package Export Tests
 * 
 * Tests to validate all constructs can be imported and TypeScript declarations work correctly.
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5
 */

describe('Package Exports', () => {
  test('should export all main constructs from main entry point', () => {
    // Test that we can import the main package
    const pkg = require('../dist/index.js');
    
    // Verify core constructs are exported
    expect(pkg.FunctionConstruct).toBeDefined();
    expect(pkg.DynamoCostruct).toBeDefined(); // Note: actual export has typo
    expect(pkg.RestApiConstruct).toBeDefined();
    expect(pkg.GraphQlApiConstruct).toBeDefined();
    expect(pkg.WebSocketApiConstruct).toBeDefined();
    expect(pkg.WebAppConstruct).toBeDefined();
    expect(pkg.CognitoConstruct).toBeDefined();
    expect(pkg.AuthConstruct).toBeDefined();
    expect(pkg.PipeConstruct).toBeDefined();
    expect(pkg.WebIDEConstruct).toBeDefined();
    
    // Verify specialized database constructs are exported
    expect(pkg.TinyVectorDBConstruct).toBeDefined();
  });

  test('should export constructs as functions/classes', () => {
    const pkg = require('../dist/index.js');
    
    // Verify exports are functions (constructors)
    expect(typeof pkg.FunctionConstruct).toBe('function');
    expect(typeof pkg.DynamoCostruct).toBe('function'); // Note: actual export has typo
    expect(typeof pkg.RestApiConstruct).toBe('function');
    expect(typeof pkg.WebAppConstruct).toBe('function');
  });

  test('should have TypeScript declaration files', () => {
    const fs = require('fs');
    const path = require('path');
    
    // Check main declaration file exists
    expect(fs.existsSync(path.join(__dirname, '../dist/index.d.ts'))).toBe(true);
    
    // Check that construct declaration files exist
    expect(fs.existsSync(path.join(__dirname, '../dist/compute/lambda/function-construct.d.ts'))).toBe(true);
    expect(fs.existsSync(path.join(__dirname, '../dist/database/dynamo/dynamo-construct.d.ts'))).toBe(true);
    expect(fs.existsSync(path.join(__dirname, '../dist/api/rest/rest-api-construct.d.ts'))).toBe(true);
    expect(fs.existsSync(path.join(__dirname, '../dist/webapp/webapp-construct.d.ts'))).toBe(true);
  });

  test('should support individual construct imports', () => {
    // Test tree-shaking friendly imports
    const { FunctionConstruct } = require('../dist/compute/lambda');
    const { DynamoCostruct } = require('../dist/database/dynamo'); // Note: actual export has typo
    const { RestApiConstruct } = require('../dist/api/rest');
    const { WebAppConstruct } = require('../dist/webapp');
    
    expect(FunctionConstruct).toBeDefined();
    expect(DynamoCostruct).toBeDefined(); // Note: actual export has typo
    expect(RestApiConstruct).toBeDefined();
    expect(WebAppConstruct).toBeDefined();
  });
});