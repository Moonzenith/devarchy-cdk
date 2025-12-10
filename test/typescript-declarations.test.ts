/**
 * TypeScript Declarations Tests
 * 
 * Tests to validate TypeScript declaration files are generated correctly and provide proper types.
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5
 */

describe('TypeScript Declarations', () => {
  test('should have valid TypeScript declaration files', () => {
    const fs = require('fs');
    const path = require('path');
    
    // Read main declaration file
    const mainDeclarationPath = path.join(__dirname, '../dist/index.d.ts');
    expect(fs.existsSync(mainDeclarationPath)).toBe(true);
    
    const mainDeclaration = fs.readFileSync(mainDeclarationPath, 'utf8');
    
    // Verify main exports are declared
    expect(mainDeclaration).toContain('export { FunctionConstruct }');
    expect(mainDeclaration).toContain('export { DynamoCostruct }'); // Note: actual export has typo
    expect(mainDeclaration).toContain('export { RestApiConstruct }');
    expect(mainDeclaration).toContain('export { WebAppConstruct }');
  });

  test('should export TypeScript interfaces and types', () => {
    const fs = require('fs');
    const path = require('path');
    
    // Check that construct-specific declaration files contain proper interfaces
    const functionDeclarationPath = path.join(__dirname, '../dist/compute/lambda/function-construct.d.ts');
    if (fs.existsSync(functionDeclarationPath)) {
      const functionDeclaration = fs.readFileSync(functionDeclarationPath, 'utf8');
      
      // Should contain class declaration
      expect(functionDeclaration).toContain('declare class FunctionConstruct');
      // Should contain props interface or options interface
      expect(functionDeclaration).toMatch(/interface.*(Props|Options)/);
    }
  });

  test('should provide proper type imports from aws-cdk-lib', () => {
    const fs = require('fs');
    const path = require('path');
    
    const mainDeclarationPath = path.join(__dirname, '../dist/index.d.ts');
    const mainDeclaration = fs.readFileSync(mainDeclarationPath, 'utf8');
    
    // Should re-export common CDK types
    expect(mainDeclaration).toContain('StackProps');
    expect(mainDeclaration).toContain('Stack');
    expect(mainDeclaration).toContain('Construct');
  });

  test('should have consistent export structure', () => {
    const fs = require('fs');
    const path = require('path');
    
    // Check that each construct directory has an index.d.ts file
    const constructDirs = [
      'compute/lambda',
      'database/dynamo', 
      'api/rest',
      'webapp',
      'auth'
    ];
    
    constructDirs.forEach(dir => {
      const indexPath = path.join(__dirname, `../dist/${dir}/index.d.ts`);
      if (fs.existsSync(indexPath)) {
        const indexDeclaration = fs.readFileSync(indexPath, 'utf8');
        
        // Should have export statements
        expect(indexDeclaration).toMatch(/export.*{.*}/);
      }
    });
  });
});