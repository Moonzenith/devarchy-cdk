/**
 * Construct Instantiation Tests
 * 
 * Integration tests for basic construct instantiation to ensure constructs can be created.
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5
 */

import { App, Stack } from 'aws-cdk-lib';
import { Construct } from 'constructs';

// Import constructs from dist (compiled output)
const {
  FunctionConstruct,
  DynamoCostruct, // Note: actual export has typo
  RestApiConstruct,
  WebAppConstruct,
} = require('../dist/index.js');

describe('Construct Instantiation', () => {
  let app: App;
  let stack: Stack;
  let scope: Construct;

  beforeEach(() => {
    app = new App();
    stack = new Stack(app, 'TestStack');
    scope = stack;
  });

  test('should instantiate FunctionConstruct', () => {
    expect(() => {
      new FunctionConstruct(scope, 'TestFunction');
    }).not.toThrow();
  });

  test('should instantiate DynamoCostruct', () => {
    expect(() => {
      new DynamoCostruct(scope, 'TestDynamo');
    }).not.toThrow();
  });

  test('should instantiate RestApiConstruct', () => {
    expect(() => {
      new RestApiConstruct(scope, 'TestRestApi');
    }).not.toThrow();
  });

  test('should instantiate WebAppConstruct', () => {
    expect(() => {
      new WebAppConstruct(scope, 'TestWebApp', {
        domainName: 'test.example.com',
      });
    }).not.toThrow();
  });

  test('should create constructs with proper CDK structure', () => {
    const func = new FunctionConstruct(scope, 'TestFunction', {
      functionName: 'test-function',
      handler: 'index.handler',
      runtime: 'nodejs18.x',
      code: 'exports.handler = async () => ({ statusCode: 200 });',
    });

    // Verify the construct has proper CDK structure
    expect(func.node).toBeDefined();
    expect(func.node.id).toBe('TestFunction');
    expect(func.node.scope).toBe(scope);
  });

  test('should handle construct props validation', () => {
    // Test that constructs can be created with minimal parameters
    expect(() => {
      new FunctionConstruct(scope, 'ValidFunction');
    }).not.toThrow();
  });
});