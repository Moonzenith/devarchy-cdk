const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧹 Starting clean process...');

// Define directories and files to clean
const cleanTargets = [
  'dist',
  'node_modules/.cache',
  '*.tsbuildinfo',
  'coverage'
];

// Clean each target
for (const target of cleanTargets) {
  try {
    const targetPath = path.join(__dirname, '..', target);

    if (target.includes('*')) {
      // Handle glob patterns
      console.log(`🗑️  Cleaning ${target}...`);
      execSync(`npx rimraf "${target}"`, { cwd: path.join(__dirname, '..'), stdio: 'pipe' });
    } else if (fs.existsSync(targetPath)) {
      console.log(`🗑️  Cleaning ${target}...`);
      execSync(`npx rimraf "${targetPath}"`, { stdio: 'pipe' });
      console.log(`✅ Cleaned ${target}`);
    } else {
      console.log(`⏭️  Skipping ${target} (doesn't exist)`);
    }
  } catch (error) {
    console.warn(`⚠️  Warning: Could not clean ${target}:`, error.message);
  }
}

// Verify main build artifacts are removed
const distPath = path.join(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  console.warn('⚠️  Warning: dist directory still exists after cleaning');
} else {
  console.log('✅ Build artifacts successfully removed');
}

// Clean npm cache if requested
if (process.argv.includes('--deep')) {
  console.log('🧹 Performing deep clean (npm cache)...');
  try {
    execSync('npm cache clean --force', { stdio: 'inherit' });
    console.log('✅ npm cache cleaned');
  } catch (error) {
    console.warn('⚠️  Warning: Could not clean npm cache:', error.message);
  }
}

// Clean node_modules if requested
if (process.argv.includes('--all')) {
  console.log('🧹 Performing full clean (including node_modules)...');
  try {
    const nodeModulesPath = path.join(__dirname, '../node_modules');
    if (fs.existsSync(nodeModulesPath)) {
      execSync(`npx rimraf "${nodeModulesPath}"`, { stdio: 'inherit' });
      console.log('✅ node_modules removed');
      console.log('💡 Run "npm install" to restore dependencies');
    }
  } catch (error) {
    console.warn('⚠️  Warning: Could not remove node_modules:', error.message);
  }
}

console.log('🎉 Clean completed successfully!');
console.log('');
console.log('Clean options:');
console.log('  • node scripts/clean.js          - Standard clean (dist, cache)');
console.log('  • node scripts/clean.js --deep   - Deep clean (includes npm cache)');
console.log('  • node scripts/clean.js --all    - Full clean (includes node_modules)');