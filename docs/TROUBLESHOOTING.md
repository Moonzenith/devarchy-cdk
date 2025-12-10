# DevArchy CDK Troubleshooting Guide

This guide helps you resolve common issues when installing and using DevArchy CDK.

## Table of Contents

- [Installation Issues](#installation-issues)
- [Peer Dependency Errors](#peer-dependency-errors)
- [Node.js Version Issues](#nodejs-version-issues)
- [TypeScript Issues](#typescript-issues)
- [Build and Import Errors](#build-and-import-errors)
- [Runtime Errors](#runtime-errors)
- [Debugging Tips](#debugging-tips)

## Installation Issues

### Error: `npm WARN devarchy-cdk@x.x.x requires a peer of aws-cdk-lib@^2.0.0 but none is installed`

**Cause**: DevArchy CDK requires AWS CDK as a peer dependency, but it's not installed in your project.

**Solution**: Install the required peer dependencies:

```bash
# Using npm
npm install aws-cdk-lib constructs

# Using yarn
yarn add aws-cdk-lib constructs

# Using pnpm
pnpm add aws-cdk-lib constructs
```

**Why peer dependencies?** DevArchy CDK uses peer dependencies to:
- Avoid version conflicts with your existing CDK installation
- Reduce package size
- Let you control which CDK version to use

### Error: `Module not found: Can't resolve 'devarchy-cdk'`

**Cause**: The package is not installed or not properly imported.

**Solutions**:

1. **Check installation**:
   ```bash
   npm list devarchy-cdk
   ```

2. **Reinstall if needed**:
   ```bash
   npm install devarchy-cdk
   ```

3. **Check import syntax**:
   ```typescript
   // ✅ Correct
   import { FunctionConstruct } from 'devarchy-cdk';
   
   // ❌ Incorrect
   import { FunctionConstruct } from 'devarchy-cdk/src/compute/lambda';
   ```

## Peer Dependency Errors

### Error: `DevArchy CDK Peer Dependencies Error`

**Cause**: Required peer dependencies are missing or incompatible.

**Full error example**:
```
❌ DevArchy CDK Peer Dependencies Error

🚫 Missing required peer dependencies: aws-cdk-lib, constructs

💡 To fix this, install the missing dependencies:

   Using npm:
   npm install aws-cdk-lib constructs

   Using yarn:
   yarn add aws-cdk-lib constructs

   Using pnpm:
   pnpm add aws-cdk-lib constructs
```

**Solutions**:

1. **Install missing dependencies**:
   ```bash
   npm install aws-cdk-lib@^2.0.0 constructs@^10.0.0
   ```

2. **Check version compatibility**:
   ```bash
   npm list aws-cdk-lib constructs
   ```

3. **Update incompatible versions**:
   ```bash
   npm install aws-cdk-lib@latest constructs@latest
   ```

### Error: `Incompatible peer dependency versions found`

**Cause**: Installed CDK versions are too old.

**Example error**:
```
🔄 Incompatible peer dependency versions found:

   • aws-cdk-lib: found 1.9.0, required ^2.0.0
   • constructs: found 9.0.0, required ^10.0.0
```

**Solution**: Upgrade to compatible versions:
```bash
npm install aws-cdk-lib@^2.0.0 constructs@^10.0.0
```

## Node.js Version Issues

### Error: `Node.js version vX.X.X is not supported`

**Cause**: DevArchy CDK requires Node.js >= 18.0.0.

**Full error example**:
```
❌ Node.js version v16.20.0 is not supported.
📋 DevArchy CDK requires Node.js >= 18.0.0

💡 Please upgrade your Node.js version:
   • Visit https://nodejs.org to download the latest LTS version
   • Or use a version manager like nvm, fnm, or volta

🔍 Current LTS versions:
   • Node.js 18.x (Active LTS)
   • Node.js 20.x (Current)
```

**Solutions**:

1. **Using Node Version Manager (nvm)**:
   ```bash
   # Install and use Node.js 18
   nvm install 18
   nvm use 18
   
   # Or install and use Node.js 20
   nvm install 20
   nvm use 20
   ```

2. **Using fnm**:
   ```bash
   fnm install 18
   fnm use 18
   ```

3. **Using Volta**:
   ```bash
   volta install node@18
   ```

4. **Direct installation**: Visit [nodejs.org](https://nodejs.org) and download the latest LTS version.

### Bypassing Version Validation (Development Only)

For development or testing purposes, you can bypass validation:

```bash
export DEVARCHY_CDK_SKIP_VALIDATION=true
```

**⚠️ Warning**: This is not recommended for production use and may cause unexpected issues.

## TypeScript Issues

### Error: `Cannot find module 'devarchy-cdk' or its corresponding type declarations`

**Cause**: TypeScript can't find the package or its type definitions.

**Solutions**:

1. **Check TypeScript configuration**:
   ```json
   // tsconfig.json
   {
     "compilerOptions": {
       "moduleResolution": "node",
       "esModuleInterop": true,
       "allowSyntheticDefaultImports": true
     }
   }
   ```

2. **Verify package installation**:
   ```bash
   npm list devarchy-cdk
   ```

3. **Check import paths**:
   ```typescript
   // ✅ Correct - use main exports
   import { FunctionConstruct, DynamoCostruct } from 'devarchy-cdk';
   
   // ❌ Incorrect - don't import from internal paths
   import { FunctionConstruct } from 'devarchy-cdk/dist/compute/lambda';
   ```

### Error: `Type 'X' is not assignable to type 'Y'`

**Cause**: Version mismatch between DevArchy CDK and AWS CDK types.

**Solution**: Ensure compatible versions:
```bash
npm install aws-cdk-lib@^2.0.0 @types/node@^18.0.0
```

## Build and Import Errors

### Error: `Cannot resolve module 'aws-cdk-lib'`

**Cause**: AWS CDK is not installed as a peer dependency.

**Solution**:
```bash
npm install aws-cdk-lib constructs
```

### Error: `Module build failed: Error: Cannot find module`

**Cause**: Missing dependencies or incorrect import paths.

**Solutions**:

1. **Clean and reinstall**:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

2. **Check import syntax**:
   ```typescript
   // ✅ Correct
   import { FunctionConstruct } from 'devarchy-cdk';
   
   // ✅ Also correct - specific imports
   import { FunctionConstruct } from 'devarchy-cdk';
   import type { FunctionOptions } from 'devarchy-cdk';
   ```

## Runtime Errors

### Error: `Cannot read property 'X' of undefined`

**Cause**: Incorrect construct usage or missing required properties.

**Common solutions**:

1. **Check construct initialization**:
   ```typescript
   // ✅ Correct
   const fn = new FunctionConstruct(this, 'MyFunction');
   fn.code('exports.handler = async () => ({ statusCode: 200 });');
   
   // ❌ Incorrect - missing code
   const fn = new FunctionConstruct(this, 'MyFunction');
   // fn.code() not called
   ```

2. **Verify required parameters**:
   ```typescript
   // Check the construct documentation for required methods
   ```

### Error: `Stack trace points to compiled JavaScript instead of TypeScript`

**Cause**: Source maps are not working properly.

**Solution**: Source maps are automatically generated. To debug:

1. **Check source maps exist**:
   ```bash
   ls node_modules/devarchy-cdk/dist/*.map
   ```

2. **Enable source map support in Node.js**:
   ```bash
   node --enable-source-maps your-app.js
   ```

## Debugging Tips

### Enable Debug Logging

Set environment variables for more detailed logging:

```bash
# Enable CDK debug logging
export CDK_DEBUG=true

# Enable AWS SDK debug logging
export AWS_SDK_JS_LOG_LEVEL=debug
```

### Check Package Contents

Verify the package was installed correctly:

```bash
# List package contents
npm list devarchy-cdk

# Check package files
ls node_modules/devarchy-cdk/dist/
```

### Validate Installation

Create a simple test file to verify everything works:

```typescript
// test-devarchy.ts
import { validatePeerDependencies, validateNodeVersion } from 'devarchy-cdk';

console.log('Node.js validation:', validateNodeVersion());
console.log('Peer dependencies:', validatePeerDependencies());
```

Run it:
```bash
npx ts-node test-devarchy.ts
```

### Common Import Patterns

```typescript
// ✅ Import specific constructs
import { 
  FunctionConstruct, 
  DynamoCostruct, 
  RestApiConstruct 
} from 'devarchy-cdk';

// ✅ Import types
import type { 
  FunctionOptions,
  StackProps 
} from 'devarchy-cdk';

// ✅ Import CDK types (re-exported for convenience)
import type { Stack, Construct } from 'devarchy-cdk';

// ❌ Don't import from internal paths
import { FunctionConstruct } from 'devarchy-cdk/dist/compute/lambda';
```

## Getting Help

If you're still experiencing issues:

1. **Check the GitHub Issues**: [DevArchy CDK Issues](https://github.com/diegotorres0303/devarchy-cdk/issues)
2. **Create a new issue** with:
   - Your Node.js version (`node --version`)
   - Your npm/yarn version
   - Your package.json dependencies
   - Complete error message
   - Minimal reproduction case

3. **Include environment information**:
   ```bash
   node --version
   npm --version
   npm list aws-cdk-lib constructs devarchy-cdk
   ```

## Version Compatibility Matrix

| DevArchy CDK | Node.js | AWS CDK | Constructs |
|--------------|---------|---------|------------|
| 0.2.x        | ≥18.0.0 | ^2.0.0  | ^10.0.0    |

## Quick Fixes Checklist

- [ ] Node.js version ≥ 18.0.0
- [ ] `aws-cdk-lib@^2.0.0` installed
- [ ] `constructs@^10.0.0` installed
- [ ] Using correct import paths
- [ ] TypeScript configuration includes `moduleResolution: "node"`
- [ ] No mixing of CDK v1 and v2 dependencies
- [ ] Clean `node_modules` and reinstall if needed