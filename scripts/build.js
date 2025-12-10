const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔨 Starting build process...');

// Step 1: Clean previous build
console.log('🧹 Cleaning previous build...');
try {
  execSync('npx rimraf dist', { stdio: 'inherit' });
  console.log('✅ Clean completed');
} catch (error) {
  console.error('❌ Clean failed:', error.message);
  process.exit(1);
}

// Step 2: TypeScript compilation
console.log('🔨 Compiling TypeScript...');
try {
  execSync('npx tsc -p tsconfig.build.json', { stdio: 'inherit' });
  console.log('✅ TypeScript compilation completed');
} catch (error) {
  console.error('❌ TypeScript compilation failed:', error.message);
  process.exit(1);
}

// Step 3: Validate build output
console.log('🔍 Validating build output...');

const distPath = path.join(__dirname, '../dist');
const indexJsPath = path.join(distPath, 'index.js');
const indexDtsPath = path.join(distPath, 'index.d.ts');

// Check if main entry points exist
if (!fs.existsSync(indexJsPath)) {
  console.error('❌ Build validation failed: index.js not found in dist/');
  process.exit(1);
}

if (!fs.existsSync(indexDtsPath)) {
  console.error('❌ Build validation failed: index.d.ts not found in dist/');
  process.exit(1);
}

// Check if dist directory has expected structure
const expectedDirs = ['api', 'auth', 'compute', 'database', 'webapp'];
for (const dir of expectedDirs) {
  const dirPath = path.join(distPath, dir);
  if (!fs.existsSync(dirPath)) {
    console.warn(`⚠️  Warning: Expected directory ${dir} not found in dist/`);
  }
}

// Validate that exports are accessible
console.log('🔍 Validating exports accessibility...');
try {
  const pkg = require(indexJsPath);
  
  // Check if main exports exist (basic validation)
  const criticalExports = ['FunctionConstruct', 'DynamoCostruct', 'RestApiConstruct', 'WebAppConstruct'];
  const missingExports = criticalExports.filter(exportName => !pkg[exportName]);
  
  if (missingExports.length > 0) {
    console.error(`❌ Build validation failed: Missing critical exports: ${missingExports.join(', ')}`);
    process.exit(1);
  }
  
  console.log('✅ Export validation passed');
} catch (error) {
  console.error('❌ Export validation failed:', error.message);
  process.exit(1);
}

// Step 4: Check TypeScript declaration files
console.log('🔍 Validating TypeScript declarations...');
try {
  const dtsContent = fs.readFileSync(indexDtsPath, 'utf8');
  
  // Basic validation that declaration file has exports
  if (!dtsContent.includes('export')) {
    console.error('❌ Declaration file validation failed: No exports found in index.d.ts');
    process.exit(1);
  }
  
  console.log('✅ TypeScript declarations validated');
} catch (error) {
  console.error('❌ Declaration file validation failed:', error.message);
  process.exit(1);
}

// Step 5: Report build statistics
console.log('📊 Build statistics:');
try {
  const stats = fs.statSync(distPath);
  console.log(`📁 Build output directory: ${distPath}`);
  
  // Count files in dist
  const countFiles = (dir) => {
    let count = 0;
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const itemPath = path.join(dir, item);
      const stat = fs.statSync(itemPath);
      if (stat.isDirectory()) {
        count += countFiles(itemPath);
      } else {
        count++;
      }
    }
    return count;
  };
  
  const fileCount = countFiles(distPath);
  console.log(`📄 Total files generated: ${fileCount}`);
  
} catch (error) {
  console.warn('⚠️  Could not generate build statistics:', error.message);
}

console.log('🎉 Build completed successfully!');
console.log('');
console.log('Next steps:');
console.log('  • Run "npm run test:package" to test the package');
console.log('  • Run "npm run test" to run all tests');
console.log('  • Run "npm publish" to publish the package');