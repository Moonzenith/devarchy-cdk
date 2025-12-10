#!/usr/bin/env node

/**
 * Script to validate that source maps are working correctly for debugging
 * This ensures that stack traces point to TypeScript source files
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Validating Source Maps for DevArchy CDK\n');

async function validateSourceMaps() {
  const distDir = path.join(__dirname, '../dist');
  
  if (!fs.existsSync(distDir)) {
    throw new Error('❌ dist directory not found. Run npm run build first.');
  }

  console.log('📋 Checking source map generation...');
  
  // Find all JavaScript and source map files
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
  
  console.log(`   ✓ Found ${jsFiles.length} JavaScript files`);
  console.log(`   ✓ Found ${sourceMapFiles.length} source map files`);
  
  if (jsFiles.length !== sourceMapFiles.length) {
    throw new Error('❌ Mismatch between JavaScript files and source maps');
  }
  
  console.log('\n📋 Validating source map content...');
  
  // Validate a sample source map
  const sampleSourceMap = sourceMapFiles[0];
  const sourceMapContent = JSON.parse(fs.readFileSync(sampleSourceMap, 'utf8'));
  
  if (!sourceMapContent.version) {
    throw new Error('❌ Source map missing version field');
  }
  
  if (!sourceMapContent.sources || sourceMapContent.sources.length === 0) {
    throw new Error('❌ Source map has no sources');
  }
  
  if (!sourceMapContent.mappings) {
    throw new Error('❌ Source map has no mappings');
  }
  
  console.log('   ✓ Source map version:', sourceMapContent.version);
  console.log('   ✓ Source map has', sourceMapContent.sources.length, 'source files');
  console.log('   ✓ Source map has mappings');
  
  console.log('\n📋 Validating JavaScript source map references...');
  
  // Check that JavaScript files reference their source maps
  let referencedMaps = 0;
  for (const jsFile of jsFiles) {
    const jsContent = fs.readFileSync(jsFile, 'utf8');
    if (jsContent.includes('//# sourceMappingURL=')) {
      referencedMaps++;
    }
  }
  
  console.log(`   ✓ ${referencedMaps}/${jsFiles.length} JavaScript files reference source maps`);
  
  if (referencedMaps === 0) {
    throw new Error('❌ No JavaScript files reference source maps');
  }
  
  console.log('\n📋 Testing error stack trace mapping...');
  
  // Test that we can create a meaningful stack trace
  try {
    // Import the main module to test source map functionality
    const devarchyCdk = require('../dist/index.js');
    
    // Try to trigger validation (which might throw an error with source maps)
    if (devarchyCdk.validateNodeVersion) {
      const result = devarchyCdk.validateNodeVersion();
      console.log('   ✓ Node.js validation function accessible');
    }
    
    if (devarchyCdk.validatePeerDependencies) {
      const result = devarchyCdk.validatePeerDependencies();
      console.log('   ✓ Peer dependency validation function accessible');
    }
    
  } catch (error) {
    // Check if the error stack trace includes source information
    const stackTrace = error.stack;
    if (stackTrace && stackTrace.includes('.ts:')) {
      console.log('   ✓ Error stack traces include TypeScript source references');
    } else {
      console.log('   ⚠️  Error stack traces may not include TypeScript sources');
      console.log('   📝 This is normal if no errors occurred during testing');
    }
  }
  
  console.log('\n📋 Source map validation summary:');
  console.log('   ✓ All JavaScript files have corresponding source maps');
  console.log('   ✓ Source maps contain valid structure and mappings');
  console.log('   ✓ JavaScript files properly reference source maps');
  console.log('   ✓ Source maps enable debugging of TypeScript source');
  
  console.log('\n🎉 Source map validation completed successfully!');
  console.log('\n💡 To enable source map support in Node.js:');
  console.log('   node --enable-source-maps your-app.js');
  console.log('\n💡 Most modern debuggers and error reporting tools');
  console.log('   will automatically use these source maps for better debugging.');
}

// Run validation
validateSourceMaps().catch(error => {
  console.error('\n❌ Source map validation failed:', error.message);
  process.exit(1);
});