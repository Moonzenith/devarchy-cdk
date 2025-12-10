#!/usr/bin/env node

/**
 * Comprehensive validation script for DevArchy CDK error handling
 * Tests various error scenarios and validates error message quality
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 DevArchy CDK Error Handling Validation\n');

// Test scenarios
const tests = [
  {
    name: 'Node.js Version Validation',
    test: testNodeVersionValidation
  },
  {
    name: 'Source Maps Generation',
    test: testSourceMaps
  },
  {
    name: 'Package Structure Validation',
    test: testPackageStructure
  },
  {
    name: 'Error Message Quality',
    test: testErrorMessageQuality
  },
  {
    name: 'TypeScript Declarations',
    test: testTypeScriptDeclarations
  }
];

async function runValidation() {
  let passed = 0;
  let total = tests.length;

  console.log(`Running ${total} validation tests...\n`);

  for (const test of tests) {
    console.log(`📋 ${test.name}`);
    try {
      await test.test();
      console.log('   ✅ PASSED\n');
      passed++;
    } catch (error) {
      console.log(`   ❌ FAILED: ${error.message}\n`);
    }
  }

  console.log(`📊 Results: ${passed}/${total} tests passed`);
  
  if (passed === total) {
    console.log('🎉 All error handling validations passed!');
    process.exit(0);
  } else {
    console.log('⚠️  Some validations failed. Check the output above.');
    process.exit(1);
  }
}

async function testNodeVersionValidation() {
  const { validateNodeVersion } = require('../dist/utils/peer-dependency-validator.js');
  
  // Test current version (should work since we're running)
  const currentResult = validateNodeVersion();
  
  // Mock different Node.js versions
  const originalVersion = process.version;
  
  try {
    // Test supported version
    Object.defineProperty(process, 'version', { value: 'v18.17.0', writable: true });
    const supportedResult = validateNodeVersion();
    if (!supportedResult.isValid) {
      throw new Error('Should support Node.js 18.17.0');
    }
    
    // Test unsupported version
    Object.defineProperty(process, 'version', { value: 'v16.20.0', writable: true });
    const unsupportedResult = validateNodeVersion();
    if (unsupportedResult.isValid) {
      throw new Error('Should not support Node.js 16.20.0');
    }
    
    // Validate error message quality
    if (!unsupportedResult.error.includes('Node.js version v16.20.0 is not supported')) {
      throw new Error('Error message should include specific version');
    }
    
    if (!unsupportedResult.error.includes('nodejs.org')) {
      throw new Error('Error message should include upgrade instructions');
    }
    
    console.log('   ✓ Version validation logic works correctly');
    console.log('   ✓ Error messages are helpful and actionable');
    
  } finally {
    // Restore original version
    Object.defineProperty(process, 'version', { value: originalVersion, writable: true });
  }
}

async function testSourceMaps() {
  const distDir = path.join(__dirname, '../dist');
  
  if (!fs.existsSync(distDir)) {
    throw new Error('dist directory not found. Run npm run build first.');
  }
  
  // Find all JavaScript files
  const jsFiles = [];
  const sourceMapFiles = [];
  
  function findFiles(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory()) {
        findFiles(filePath);
      } else if (file.endsWith('.js')) {
        jsFiles.push(filePath);
      } else if (file.endsWith('.js.map')) {
        sourceMapFiles.push(filePath);
      }
    }
  }
  
  findFiles(distDir);
  
  if (jsFiles.length === 0) {
    throw new Error('No JavaScript files found in dist directory');
  }
  
  if (sourceMapFiles.length === 0) {
    throw new Error('No source map files found in dist directory');
  }
  
  // Validate source map content
  const sampleSourceMap = sourceMapFiles[0];
  const sourceMapContent = JSON.parse(fs.readFileSync(sampleSourceMap, 'utf8'));
  
  if (!sourceMapContent.sources || sourceMapContent.sources.length === 0) {
    throw new Error('Source map has no sources');
  }
  
  if (!sourceMapContent.mappings) {
    throw new Error('Source map has no mappings');
  }
  
  // Check that JavaScript files reference their source maps
  const sampleJsFile = jsFiles[0];
  const jsContent = fs.readFileSync(sampleJsFile, 'utf8');
  
  if (!jsContent.includes('//# sourceMappingURL=')) {
    throw new Error('JavaScript files do not reference source maps');
  }
  
  console.log(`   ✓ Found ${jsFiles.length} JavaScript files`);
  console.log(`   ✓ Found ${sourceMapFiles.length} source map files`);
  console.log('   ✓ Source maps are properly formatted');
  console.log('   ✓ JavaScript files reference source maps');
}

async function testPackageStructure() {
  const packageJson = require('../package.json');
  const distDir = path.join(__dirname, '../dist');
  
  // Validate package.json structure
  if (!packageJson.main) {
    throw new Error('package.json missing main field');
  }
  
  if (!packageJson.types) {
    throw new Error('package.json missing types field');
  }
  
  if (!packageJson.engines || !packageJson.engines.node) {
    throw new Error('package.json missing Node.js engine requirement');
  }
  
  if (!packageJson.peerDependencies) {
    throw new Error('package.json missing peerDependencies');
  }
  
  // Validate main entry point exists
  const mainFile = path.join(__dirname, '..', packageJson.main);
  if (!fs.existsSync(mainFile)) {
    throw new Error(`Main entry point ${packageJson.main} does not exist`);
  }
  
  // Validate types entry point exists
  const typesFile = path.join(__dirname, '..', packageJson.types);
  if (!fs.existsSync(typesFile)) {
    throw new Error(`Types entry point ${packageJson.types} does not exist`);
  }
  
  // Validate required peer dependencies
  const requiredPeerDeps = ['aws-cdk-lib', 'constructs'];
  for (const dep of requiredPeerDeps) {
    if (!packageJson.peerDependencies[dep]) {
      throw new Error(`Missing required peer dependency: ${dep}`);
    }
  }
  
  console.log('   ✓ package.json structure is valid');
  console.log('   ✓ Entry points exist');
  console.log('   ✓ Peer dependencies are properly configured');
}

async function testErrorMessageQuality() {
  const { validateNodeVersion } = require('../dist/utils/peer-dependency-validator.js');
  
  // Test error message formatting
  const originalVersion = process.version;
  
  try {
    Object.defineProperty(process, 'version', { value: 'v14.21.0', writable: true });
    const result = validateNodeVersion();
    
    if (result.isValid) {
      throw new Error('Should fail for Node.js 14.21.0');
    }
    
    const errorMessage = result.error;
    
    // Check for required elements in error message
    const requiredElements = [
      '❌', // Error indicator
      'Node.js version v14.21.0 is not supported', // Specific version
      'DevArchy CDK requires Node.js >= 18.0.0', // Requirement
      '💡', // Solution indicator
      'nodejs.org', // Upgrade source
      'version manager', // Alternative upgrade method
      'LTS' // Version recommendation
    ];
    
    for (const element of requiredElements) {
      if (!errorMessage.includes(element)) {
        throw new Error(`Error message missing required element: ${element}`);
      }
    }
    
    // Check message structure
    const lines = errorMessage.split('\n');
    if (lines.length < 5) {
      throw new Error('Error message should be multi-line with detailed information');
    }
    
    console.log('   ✓ Error messages include all required elements');
    console.log('   ✓ Error messages are well-formatted');
    console.log('   ✓ Error messages provide actionable solutions');
    
  } finally {
    Object.defineProperty(process, 'version', { value: originalVersion, writable: true });
  }
}

async function testTypeScriptDeclarations() {
  const distDir = path.join(__dirname, '../dist');
  
  // Find all TypeScript declaration files
  const dtsFiles = [];
  
  function findDtsFiles(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory()) {
        findDtsFiles(filePath);
      } else if (file.endsWith('.d.ts')) {
        dtsFiles.push(filePath);
      }
    }
  }
  
  findDtsFiles(distDir);
  
  if (dtsFiles.length === 0) {
    throw new Error('No TypeScript declaration files found');
  }
  
  // Check main index.d.ts exists
  const mainDtsFile = path.join(distDir, 'index.d.ts');
  if (!fs.existsSync(mainDtsFile)) {
    throw new Error('Main index.d.ts file not found');
  }
  
  // Validate main declaration file content
  const mainDtsContent = fs.readFileSync(mainDtsFile, 'utf8');
  
  const expectedExports = [
    'GraphQlApiConstruct',
    'RestApiConstruct', 
    'FunctionConstruct',
    'DynamoCostruct',
    'validatePeerDependencies',
    'validateNodeVersion'
  ];
  
  for (const expectedExport of expectedExports) {
    // Check if the export is present in any form (individual or combined exports)
    const exportPattern = new RegExp(`export\\s+{[^}]*\\b${expectedExport}\\b[^}]*}`);
    if (!exportPattern.test(mainDtsContent) && !mainDtsContent.includes(`export { ${expectedExport} }`)) {
      throw new Error(`Main declaration file missing export: ${expectedExport}`);
    }
  }
  
  console.log(`   ✓ Found ${dtsFiles.length} TypeScript declaration files`);
  console.log('   ✓ Main declaration file exists');
  console.log('   ✓ All expected exports are declared');
}

// Run the validation
runValidation().catch(error => {
  console.error('❌ Validation failed:', error);
  process.exit(1);
});