#!/usr/bin/env node

/**
 * Publishing script for devarchy-cdk
 * Handles the complete publishing workflow with validation
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function showUsage() {
  console.log(`
Usage: npm run publish:release [options]

Options:
  --dry-run    Perform a dry run without actually publishing
  --tag <tag>  Publish with a specific npm tag (default: latest)
  --help       Show this help message

Examples:
  npm run publish:release
  npm run publish:release -- --dry-run
  npm run publish:release -- --tag beta
`);
}

function validateEnvironment() {
  console.log('🔍 Validating environment...');
  
  // Check if logged into npm
  try {
    const whoami = execSync('npm whoami', { encoding: 'utf8' }).trim();
    console.log(`✅ Logged into npm as: ${whoami}`);
  } catch (error) {
    console.error('❌ Not logged into npm. Run: npm login');
    process.exit(1);
  }
  
  // Check git status
  try {
    const status = execSync('git status --porcelain', { encoding: 'utf8' });
    if (status.trim()) {
      console.error('❌ Git working directory is not clean. Please commit changes first.');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Failed to check git status:', error.message);
    process.exit(1);
  }
  
  // Check if on main/master branch
  try {
    const branch = execSync('git branch --show-current', { encoding: 'utf8' }).trim();
    if (!['main', 'master'].includes(branch)) {
      console.warn(`⚠️  Publishing from branch: ${branch} (not main/master)`);
    } else {
      console.log(`✅ On ${branch} branch`);
    }
  } catch (error) {
    console.warn('⚠️  Could not determine current branch');
  }
}

function validatePackage() {
  console.log('🔍 Validating package...');
  
  const packagePath = path.join(__dirname, '../package.json');
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  
  // Check required fields
  const requiredFields = ['name', 'version', 'description', 'main', 'types', 'author', 'license'];
  for (const field of requiredFields) {
    if (!packageJson[field]) {
      console.error(`❌ Missing required field in package.json: ${field}`);
      process.exit(1);
    }
  }
  
  // Check if dist directory exists
  const distPath = path.join(__dirname, '../dist');
  if (!fs.existsSync(distPath)) {
    console.error('❌ dist/ directory not found. Run: npm run build');
    process.exit(1);
  }
  
  // Check main entry points exist
  const mainFile = path.join(__dirname, '..', packageJson.main);
  const typesFile = path.join(__dirname, '..', packageJson.types);
  
  if (!fs.existsSync(mainFile)) {
    console.error(`❌ Main entry point not found: ${packageJson.main}`);
    process.exit(1);
  }
  
  if (!fs.existsSync(typesFile)) {
    console.error(`❌ Types entry point not found: ${packageJson.types}`);
    process.exit(1);
  }
  
  console.log(`✅ Package ${packageJson.name}@${packageJson.version} is valid`);
  return packageJson;
}

function runPrePublishChecks() {
  console.log('🔍 Running pre-publish checks...');
  
  try {
    // Run build and tests
    execSync('npm run test:build', { stdio: 'inherit' });
    console.log('✅ All pre-publish checks passed');
  } catch (error) {
    console.error('❌ Pre-publish checks failed');
    process.exit(1);
  }
}

function checkVersionExists(packageName, version, tag = 'latest') {
  console.log(`🔍 Checking if ${packageName}@${version} already exists...`);
  
  try {
    execSync(`npm view ${packageName}@${version}`, { stdio: 'pipe' });
    console.error(`❌ Version ${version} already exists on npm`);
    process.exit(1);
  } catch (error) {
    // Version doesn't exist, which is good
    console.log(`✅ Version ${version} is available`);
  }
}

function publishPackage(packageJson, options = {}) {
  const { dryRun = false, tag = 'latest' } = options;
  
  console.log(`📦 ${dryRun ? 'Dry run: ' : ''}Publishing ${packageJson.name}@${packageJson.version}...`);
  
  let publishCmd = 'npm publish';
  if (dryRun) {
    publishCmd += ' --dry-run';
  }
  if (tag !== 'latest') {
    publishCmd += ` --tag ${tag}`;
  }
  
  try {
    execSync(publishCmd, { stdio: 'inherit' });
    
    if (!dryRun) {
      console.log(`
🎉 Successfully published ${packageJson.name}@${packageJson.version}!

Package URL: https://www.npmjs.com/package/${packageJson.name}
Install with: npm install ${packageJson.name}

Next steps:
1. Create a GitHub release
2. Update documentation
3. Announce the release
`);
    } else {
      console.log('✅ Dry run completed successfully');
    }
    
  } catch (error) {
    console.error('❌ Publishing failed:', error.message);
    process.exit(1);
  }
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    showUsage();
    return;
  }
  
  const options = {
    dryRun: args.includes('--dry-run'),
    tag: 'latest'
  };
  
  // Parse tag option
  const tagIndex = args.indexOf('--tag');
  if (tagIndex !== -1 && args[tagIndex + 1]) {
    options.tag = args[tagIndex + 1];
  }
  
  console.log('🚀 Starting publishing workflow...');
  
  validateEnvironment();
  const packageJson = validatePackage();
  
  if (!options.dryRun) {
    checkVersionExists(packageJson.name, packageJson.version, options.tag);
  }
  
  runPrePublishChecks();
  publishPackage(packageJson, options);
}

if (require.main === module) {
  main();
}

module.exports = { validateEnvironment, validatePackage, publishPackage };