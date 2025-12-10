# Design Document

## Overview

This design outlines the technical approach for transforming the devarchy-cdk project from its current development structure into a properly organized, buildable, and publishable npm package. The design focuses on TypeScript compilation, package structure, dependency management, and publishing workflows while maintaining the existing functionality and ensuring a smooth developer experience for package consumers.

## Architecture

### Current Project Structure Analysis

The project currently has a flat structure with constructs organized by AWS service:

```
devarchy-cdk/
├── api/                  # API Gateway constructs
├── auth/                 # Cognito constructs  
├── compute/              # Lambda constructs
├── database/             # DynamoDB and custom DB constructs
├── pipeline/             # CI/CD constructs
├── webapp/               # CloudFront + S3 constructs
├── web-ide/              # Web IDE constructs
├── index.ts              # Current entry point
└── package.json          # Current package configuration
```

### Proposed Package Structure

```
devarchy-cdk/
├── src/                  # Source code (TypeScript)
│   ├── api/
│   │   ├── graphql/
│   │   ├── rest/
│   │   └── websockets/
│   ├── auth/
│   ├── compute/
│   │   └── lambda/
│   ├── database/
│   │   ├── dynamo/
│   │   ├── tiny-graph/
│   │   └── tiny-vector/
│   ├── pipeline/
│   ├── webapp/
│   ├── web-ide/
│   └── index.ts          # Main entry point
├── dist/                 # Compiled output (JavaScript + .d.ts)
│   ├── api/
│   ├── auth/
│   ├── compute/
│   ├── database/
│   ├── pipeline/
│   ├── webapp/
│   ├── web-ide/
│   ├── index.js
│   ├── index.d.ts
│   └── **/*.js, **/*.d.ts
├── test/                 # Test files
├── examples/             # Example projects (not published)
├── docs/                 # Documentation (not published)
├── scripts/              # Build and utility scripts
├── .github/              # GitHub workflows
├── tsconfig.json         # TypeScript configuration
├── tsconfig.build.json   # Build-specific TypeScript config
├── package.json          # Package configuration
├── .npmignore           # Files to exclude from npm package
└── README.md            # Package documentation
```

## Components and Interfaces

### 1. TypeScript Configuration

#### Primary TypeScript Config (tsconfig.json)
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "moduleResolution": "node",
    "resolveJsonModule": true,
    "allowSyntheticDefaultImports": true
  },
  "include": [
    "src/**/*"
  ],
  "exclude": [
    "node_modules",
    "dist",
    "test",
    "examples",
    "**/*.test.ts",
    "**/*.spec.ts"
  ]
}
```

#### Build-Specific Config (tsconfig.build.json)
```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "removeComments": false
  },
  "exclude": [
    "node_modules",
    "dist",
    "test",
    "examples",
    "**/*.test.ts",
    "**/*.spec.ts",
    "scripts"
  ]
}
```

### 2. Package Configuration

#### Enhanced package.json
```json
{
  "name": "devarchy-cdk",
  "version": "0.2.7",
  "description": "Simplified AWS CDK constructs for fullstack developers",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "files": [
    "dist/**/*",
    "README.md",
    "LICENSE",
    "CHANGELOG.md"
  ],
  "scripts": {
    "build": "npm run clean && tsc -p tsconfig.build.json",
    "clean": "rimraf dist",
    "dev": "tsc -p tsconfig.build.json --watch",
    "test": "jest",
    "test:build": "npm run build && npm run test:package",
    "test:package": "node scripts/test-package.js",
    "lint": "eslint src/**/*.ts",
    "lint:fix": "eslint src/**/*.ts --fix",
    "format": "prettier --write src/**/*.ts",
    "prepublishOnly": "npm run build && npm run test:build",
    "version": "npm run build && git add dist",
    "postversion": "git push && git push --tags"
  },
  "keywords": [
    "aws",
    "cdk",
    "infrastructure",
    "constructs",
    "typescript",
    "serverless",
    "lambda",
    "dynamodb",
    "api-gateway"
  ],
  "author": "Diego Torres",
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/[username]/devarchy-cdk.git"
  },
  "bugs": {
    "url": "https://github.com/[username]/devarchy-cdk/issues"
  },
  "homepage": "https://github.com/[username]/devarchy-cdk#readme",
  "engines": {
    "node": ">=16.0.0"
  },
  "peerDependencies": {
    "aws-cdk-lib": "^2.0.0",
    "constructs": "^10.0.0"
  },
  "devDependencies": {
    "@types/node": "^18.0.0",
    "@typescript-eslint/eslint-plugin": "^5.0.0",
    "@typescript-eslint/parser": "^5.0.0",
    "eslint": "^8.0.0",
    "jest": "^29.0.0",
    "@types/jest": "^29.0.0",
    "ts-jest": "^29.0.0",
    "prettier": "^2.8.0",
    "rimraf": "^4.0.0",
    "typescript": "^4.9.0"
  }
}
```

### 3. Entry Point Design

#### Main Entry Point (src/index.ts)
```typescript
// Core constructs
export { FunctionConstruct } from './compute/lambda';
export { DynamoConstruct } from './database/dynamo';
export { RestApiConstruct } from './api/rest';
export { GraphQlApiConstruct } from './api/graphql';
export { WebSocketApiConstruct } from './api/websockets';
export { WebAppConstruct } from './webapp';
export { CognitoConstruct } from './auth';
export { PipelineConstruct } from './pipeline';
export { WebIdeConstruct } from './web-ide';

// Specialized database constructs
export { TinyVectorConstruct } from './database/tiny-vector';
export { TinyGraphConstruct } from './database/tiny-graph';

// Re-export commonly used types from aws-cdk-lib
export type { StackProps, Stack } from 'aws-cdk-lib';
export type { Construct } from 'constructs';
```

#### Modular Exports (for tree-shaking)
Each construct directory will have its own index.ts:

```typescript
// src/compute/lambda/index.ts
export { FunctionConstruct } from './function-construct';
export type { FunctionConstructProps } from './function-construct';

// src/database/dynamo/index.ts  
export { DynamoConstruct } from './dynamo-construct';
export type { DynamoConstructProps } from './dynamo-construct';
```

### 4. Build Process Architecture

#### Build Pipeline
1. **Clean**: Remove previous build artifacts
2. **Compile**: TypeScript compilation with type checking
3. **Generate**: Create declaration files (.d.ts)
4. **Validate**: Test imports and exports
5. **Package**: Prepare files for publishing

#### Build Scripts

**scripts/build.js**
```javascript
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧹 Cleaning previous build...');
execSync('rimraf dist', { stdio: 'inherit' });

console.log('🔨 Compiling TypeScript...');
execSync('tsc -p tsconfig.build.json', { stdio: 'inherit' });

console.log('✅ Build completed successfully!');

// Validate build output
const distPath = path.join(__dirname, '../dist');
if (!fs.existsSync(path.join(distPath, 'index.js'))) {
  throw new Error('Build failed: index.js not found in dist/');
}
if (!fs.existsSync(path.join(distPath, 'index.d.ts'))) {
  throw new Error('Build failed: index.d.ts not found in dist/');
}

console.log('✅ Build validation passed!');
```

**scripts/test-package.js**
```javascript
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('📦 Testing package imports...');

// Test CommonJS import
try {
  const pkg = require('../dist/index.js');
  console.log('✅ CommonJS import successful');
  
  // Verify key exports exist
  const requiredExports = [
    'FunctionConstruct',
    'DynamoConstruct', 
    'RestApiConstruct',
    'WebAppConstruct'
  ];
  
  for (const exportName of requiredExports) {
    if (!pkg[exportName]) {
      throw new Error(`Missing export: ${exportName}`);
    }
  }
  console.log('✅ All required exports found');
  
} catch (error) {
  console.error('❌ Package test failed:', error.message);
  process.exit(1);
}

console.log('✅ Package tests passed!');
```

### 5. Dependency Management Strategy

#### Peer Dependencies Approach
- **aws-cdk-lib**: Peer dependency (user provides)
- **constructs**: Peer dependency (user provides)
- **Rationale**: Avoids version conflicts, reduces bundle size, follows CDK best practices

#### Development Dependencies
- **TypeScript**: For compilation
- **ESLint/Prettier**: For code quality
- **Jest**: For testing
- **Rimraf**: For cross-platform file cleanup

#### Runtime Dependencies
- Minimize to essential utilities only
- Avoid dependencies that duplicate CDK functionality

### 6. Publishing Workflow

#### Manual Publishing Process
1. Update version: `npm version patch|minor|major`
2. Build and test: `npm run prepublishOnly`
3. Publish: `npm publish`
4. Push tags: `git push --tags`

#### Automated Publishing (Future)
```yaml
# .github/workflows/publish.yml
name: Publish to NPM
on:
  release:
    types: [published]
jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          registry-url: 'https://registry.npmjs.org'
      - run: npm ci
      - run: npm run build
      - run: npm run test:build
      - run: npm publish
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

## Data Models

### Package Metadata Structure
```typescript
interface PackageMetadata {
  name: string;
  version: string;
  description: string;
  main: string;           // Entry point for CommonJS
  types: string;          // Entry point for TypeScript
  files: string[];        // Files to include in package
  engines: {
    node: string;         // Node.js version requirement
  };
  peerDependencies: {
    [key: string]: string;
  };
  devDependencies: {
    [key: string]: string;
  };
}
```

### Build Configuration
```typescript
interface BuildConfig {
  sourceDir: string;      // 'src'
  outputDir: string;      // 'dist'
  entryPoint: string;     // 'src/index.ts'
  tsConfig: string;       // 'tsconfig.build.json'
  includeDeclarations: boolean;
  includeSourceMaps: boolean;
  excludePatterns: string[];
}
```

## Error Handling

### Build-Time Errors
1. **TypeScript Compilation Errors**
   - Strict type checking enabled
   - Clear error messages with file locations
   - Build fails on any TypeScript error

2. **Missing Dependencies**
   - Validate peer dependencies are available
   - Clear error messages for missing packages
   - Version compatibility warnings

3. **Import/Export Validation**
   - Test all public exports are accessible
   - Validate circular dependency detection
   - Ensure tree-shaking compatibility

### Runtime Errors
1. **Constructor Validation**
   - Validate required parameters
   - Type checking for configuration objects
   - Clear error messages with usage examples

2. **Peer Dependency Validation**
   - Runtime checks for required CDK versions
   - Helpful error messages with installation instructions
   - Graceful degradation where possible

## Testing Strategy

### Build Testing
1. **Compilation Tests**
   - TypeScript compiles without errors
   - All exports are accessible
   - Declaration files are generated correctly

2. **Package Tests**
   - Import tests in clean environment
   - Verify all public APIs are accessible
   - Test both CommonJS and ES module imports

3. **Integration Tests**
   - Test constructs can be instantiated
   - Test basic functionality works
   - Test with different CDK versions

### Automated Testing
```javascript
// test/package.test.js
describe('Package Exports', () => {
  test('should export all main constructs', () => {
    const pkg = require('../dist/index.js');
    
    expect(pkg.FunctionConstruct).toBeDefined();
    expect(pkg.DynamoConstruct).toBeDefined();
    expect(pkg.RestApiConstruct).toBeDefined();
    expect(pkg.WebAppConstruct).toBeDefined();
  });
  
  test('should have TypeScript declarations', () => {
    const fs = require('fs');
    const path = require('path');
    
    expect(fs.existsSync(path.join(__dirname, '../dist/index.d.ts'))).toBe(true);
  });
});
```

## Implementation Phases

### Phase 1: Project Restructuring
1. Move source files to `src/` directory
2. Update import paths throughout codebase
3. Create new TypeScript configuration
4. Update package.json with new structure

### Phase 2: Build System Setup
1. Configure TypeScript compilation
2. Create build scripts
3. Set up clean and validation processes
4. Test build output

### Phase 3: Package Configuration
1. Update package.json metadata
2. Configure .npmignore
3. Set up entry points
4. Configure peer dependencies

### Phase 4: Testing and Validation
1. Create package tests
2. Test import scenarios
3. Validate TypeScript declarations
4. Test in clean environment

### Phase 5: Publishing Preparation
1. Create publishing scripts
2. Set up version management
3. Create release checklist
4. Test publishing process

### Phase 6: Documentation and Launch
1. Update README with npm installation
2. Document import patterns
3. Create migration guide
4. Publish first version

## Design Decisions

### 1. Source Directory Structure
**Decision**: Move all source code to `src/` directory

**Rationale**:
- Industry standard for npm packages
- Clear separation between source and build output
- Easier to configure build tools
- Prevents accidental inclusion of source in package

### 2. CommonJS Output Format
**Decision**: Compile to CommonJS with declaration files

**Rationale**:
- Maximum compatibility with Node.js ecosystem
- CDK ecosystem primarily uses CommonJS
- TypeScript declarations provide type safety
- Can add ES modules later if needed

### 3. Peer Dependencies for CDK
**Decision**: Use peer dependencies for aws-cdk-lib and constructs

**Rationale**:
- Avoids version conflicts in user projects
- Reduces package size
- Follows CDK community best practices
- Allows users to control CDK version

### 4. Strict TypeScript Configuration
**Decision**: Enable strict mode and comprehensive type checking

**Rationale**:
- Catches errors at build time
- Provides better developer experience
- Ensures type safety for consumers
- Professional package quality

### 5. Minimal Runtime Dependencies
**Decision**: Avoid runtime dependencies where possible

**Rationale**:
- Reduces security surface area
- Minimizes version conflicts
- Faster installation for users
- Leverages CDK's existing dependencies

## Integration Points

### NPM Registry Integration
- Package publishing and version management
- Automated security scanning
- Download statistics and usage metrics

### GitHub Integration
- Automated publishing on releases
- Issue tracking for package problems
- Pull request validation with build tests

### CDK Ecosystem Integration
- Compatibility with CDK Construct Hub
- Following CDK construct patterns
- Integration with CDK CLI tools

### TypeScript Ecosystem Integration
- Proper declaration file generation
- Support for IDE intellisense
- Compatibility with TypeScript strict mode

## Success Metrics

### Technical Quality
- Zero TypeScript compilation errors
- All exports accessible and typed
- Package installs without warnings
- Build process completes in under 30 seconds

### Developer Experience
- Clear import paths for all constructs
- Full TypeScript intellisense support
- Helpful error messages for common mistakes
- Documentation matches actual API

### Package Quality
- Package size under 1MB
- No unnecessary dependencies
- Proper semantic versioning
- Clean package contents (no source files)

## Future Enhancements

### Short Term
- Add ES module output format
- Set up automated publishing
- Add package size monitoring
- Create development environment setup

### Medium Term
- Add construct testing framework
- Create CLI tool for scaffolding
- Add performance benchmarking
- Set up automated security scanning

### Long Term
- Submit to CDK Construct Hub
- Add visual construct designer
- Create plugin system
- Add construct marketplace integration