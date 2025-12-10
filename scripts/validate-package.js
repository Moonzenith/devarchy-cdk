#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔍 Validating package contents and metadata...\n');

// Read package.json
const packagePath = path.join(__dirname, '../package.json');
const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

let hasErrors = false;

function logError(message) {
  console.error(`❌ ${message}`);
  hasErrors = true;
}

function logSuccess(message) {
  console.log(`✅ ${message}`);
}

function logWarning(message) {
  console.warn(`⚠️  ${message}`);
}

// 1. Validate package.json metadata
console.log('📋 Validating package.json metadata...');

// Check required fields
const requiredFields = ['name', 'version', 'description', 'main', 'types', 'author', 'license', 'repository'];
for (const field of requiredFields) {
  if (!packageJson[field]) {
    logError(`Missing required field: ${field}`);
  } else {
    logSuccess(`Required field present: ${field}`);
  }
}

// Check entry points exist
const mainFile = path.join(__dirname, '..', packageJson.main);
const typesFile = path.join(__dirname, '..', packageJson.types);

if (!fs.existsSync(mainFile)) {
  logError(`Main entry point does not exist: ${packageJson.main}`);
} else {
  logSuccess(`Main entry point exists: ${packageJson.main}`);
}

if (!fs.existsSync(typesFile)) {
  logError(`Types entry point does not exist: ${packageJson.types}`);
} else {
  logSuccess(`Types entry point exists: ${packageJson.types}`);
}

// Check keywords
if (!packageJson.keywords || packageJson.keywords.length === 0) {
  logError('No keywords specified for package discoverability');
} else if (packageJson.keywords.length < 5) {
  logWarning(`Only ${packageJson.keywords.length} keywords specified. Consider adding more for better discoverability.`);
} else {
  logSuccess(`${packageJson.keywords.length} keywords specified for discoverability`);
}

// Check repository URL format
if (packageJson.repository && packageJson.repository.url) {
  const repoUrl = packageJson.repository.url;
  if (!repoUrl.startsWith('https://github.com/')) {
    logWarning('Repository URL should use HTTPS format for GitHub');
  } else {
    logSuccess('Repository URL format is correct');
  }
}

// Check Node.js version requirement
if (!packageJson.engines || !packageJson.engines.node) {
  logWarning('No Node.js version requirement specified');
} else {
  logSuccess(`Node.js version requirement: ${packageJson.engines.node}`);
}

// Check peer dependencies
if (!packageJson.peerDependencies) {
  logError('No peer dependencies specified');
} else {
  const requiredPeerDeps = ['aws-cdk-lib', 'constructs'];
  for (const dep of requiredPeerDeps) {
    if (!packageJson.peerDependencies[dep]) {
      logError(`Missing required peer dependency: ${dep}`);
    } else {
      logSuccess(`Required peer dependency present: ${dep}`);
    }
  }
}

console.log('\n📁 Validating package files...');

// 2. Check files array in package.json
if (!packageJson.files || packageJson.files.length === 0) {
  logError('No files array specified in package.json');
} else {
  logSuccess(`Files array specified with ${packageJson.files.length} entries`);
  
  // Check each file/pattern exists
  for (const filePattern of packageJson.files) {
    const filePath = path.join(__dirname, '..', filePattern.replace('/**/*', ''));
    if (fs.existsSync(filePath)) {
      logSuccess(`Package file exists: ${filePattern}`);
    } else {
      logError(`Package file missing: ${filePattern}`);
    }
  }
}

// 3. Check required files exist
const requiredFiles = ['README.md', 'LICENSE', 'CHANGELOG.md'];
for (const file of requiredFiles) {
  const filePath = path.join(__dirname, '..', file);
  if (!fs.existsSync(filePath)) {
    logError(`Required file missing: ${file}`);
  } else {
    logSuccess(`Required file exists: ${file}`);
  }
}

console.log('\n📦 Validating package size...');

// 4. Check package size
try {
  const distSize = execSync('du -sh dist/', { encoding: 'utf8' }).trim();
  const sizeMatch = distSize.match(/^(\d+(?:\.\d+)?)(K|M|G)/);
  
  if (sizeMatch) {
    const [, size, unit] = sizeMatch;
    const sizeInKB = unit === 'K' ? parseFloat(size) : 
                     unit === 'M' ? parseFloat(size) * 1024 : 
                     parseFloat(size) * 1024 * 1024;
    
    if (sizeInKB > 5120) { // 5MB
      logWarning(`Package size is large: ${distSize.split('\t')[0]} - consider optimizing`);
    } else if (sizeInKB > 1024) { // 1MB
      logSuccess(`Package size is reasonable: ${distSize.split('\t')[0]}`);
    } else {
      logSuccess(`Package size is small: ${distSize.split('\t')[0]}`);
    }
  }
} catch (error) {
  logWarning('Could not determine package size');
}

console.log('\n🔍 Validating build output...');

// 5. Check dist directory structure
const distPath = path.join(__dirname, '../dist');
if (!fs.existsSync(distPath)) {
  logError('dist/ directory does not exist. Run npm run build first.');
} else {
  logSuccess('dist/ directory exists');
  
  // Check for JavaScript and declaration files
  const jsFiles = execSync('find dist -name "*.js" | wc -l', { encoding: 'utf8' }).trim();
  const dtsFiles = execSync('find dist -name "*.d.ts" | wc -l', { encoding: 'utf8' }).trim();
  
  logSuccess(`${jsFiles} JavaScript files generated`);
  logSuccess(`${dtsFiles} TypeScript declaration files generated`);
  
  if (parseInt(jsFiles) === 0) {
    logError('No JavaScript files found in dist/');
  }
  
  if (parseInt(dtsFiles) === 0) {
    logError('No TypeScript declaration files found in dist/');
  }
}

console.log('\n📋 Package validation summary:');

if (hasErrors) {
  console.error('\n❌ Package validation failed. Please fix the errors above before publishing.');
  process.exit(1);
} else {
  console.log('\n✅ Package validation passed! Ready for publication.');
}