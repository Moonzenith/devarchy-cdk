#!/usr/bin/env node

/**
 * Version management script for devarchy-cdk
 * Provides semantic versioning with validation and changelog support
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const VALID_TYPES = ['patch', 'minor', 'major', 'prerelease', 'prepatch', 'preminor', 'premajor'];

function showUsage() {
  console.log(`
Usage: npm run version:bump <type> [prerelease-id]

Version types:
  patch      - Bug fixes (0.0.X)
  minor      - New features (0.X.0)  
  major      - Breaking changes (X.0.0)
  prerelease - Pre-release increment (0.0.0-alpha.X)
  prepatch   - Pre-release patch (0.0.X-alpha.0)
  preminor   - Pre-release minor (0.X.0-alpha.0)
  premajor   - Pre-release major (X.0.0-alpha.0)

Examples:
  npm run version:bump patch
  npm run version:bump minor
  npm run version:bump major
  npm run version:bump prerelease alpha
  npm run version:bump prepatch beta
`);
}

function validateGitStatus() {
  try {
    const status = execSync('git status --porcelain', { encoding: 'utf8' });
    if (status.trim()) {
      console.error('❌ Git working directory is not clean. Please commit or stash changes first.');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Failed to check git status:', error.message);
    process.exit(1);
  }
}

function getCurrentVersion() {
  const packagePath = path.join(__dirname, '../package.json');
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  return packageJson.version;
}

function updateChangelog(oldVersion, newVersion) {
  const changelogPath = path.join(__dirname, '../CHANGELOG.md');
  
  if (!fs.existsSync(changelogPath)) {
    console.log('📝 Creating CHANGELOG.md...');
    const initialChangelog = `# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [${newVersion}] - ${new Date().toISOString().split('T')[0]}

### Added
- Initial npm package release

### Changed
- Restructured project for npm publishing

### Fixed
- Build and packaging issues

`;
    fs.writeFileSync(changelogPath, initialChangelog);
  } else {
    console.log('📝 Updating CHANGELOG.md...');
    const changelog = fs.readFileSync(changelogPath, 'utf8');
    const newEntry = `## [${newVersion}] - ${new Date().toISOString().split('T')[0]}

### Added
- 

### Changed
- 

### Fixed
- 

`;
    
    // Insert new entry after the header
    const lines = changelog.split('\n');
    const insertIndex = lines.findIndex(line => line.startsWith('## [')) || 6;
    lines.splice(insertIndex, 0, newEntry);
    
    fs.writeFileSync(changelogPath, lines.join('\n'));
  }
}

function bumpVersion(versionType, prereleaseId) {
  const oldVersion = getCurrentVersion();
  console.log(`📦 Current version: ${oldVersion}`);
  
  // Build version command
  let versionCmd = `npm version ${versionType}`;
  if (prereleaseId && versionType.startsWith('pre')) {
    versionCmd += ` --preid=${prereleaseId}`;
  }
  
  try {
    console.log(`🔄 Running: ${versionCmd}`);
    const newVersion = execSync(versionCmd, { encoding: 'utf8' }).trim().replace('v', '');
    
    console.log(`✅ Version bumped from ${oldVersion} to ${newVersion}`);
    
    // Update changelog
    updateChangelog(oldVersion, newVersion);
    
    console.log(`
🎉 Version ${newVersion} is ready!

Next steps:
1. Review the changes in CHANGELOG.md
2. Commit the changelog: git add CHANGELOG.md && git commit -m "Update changelog for v${newVersion}"
3. Push to remote: git push
4. Publish to npm: npm publish

Or run: npm run publish:release
`);
    
    return newVersion;
    
  } catch (error) {
    console.error('❌ Version bump failed:', error.message);
    process.exit(1);
  }
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    showUsage();
    return;
  }
  
  const versionType = args[0];
  const prereleaseId = args[1];
  
  if (!VALID_TYPES.includes(versionType)) {
    console.error(`❌ Invalid version type: ${versionType}`);
    showUsage();
    process.exit(1);
  }
  
  console.log('🔍 Validating git status...');
  validateGitStatus();
  
  console.log('🔍 Running pre-publish checks...');
  try {
    execSync('npm run test:build', { stdio: 'inherit' });
  } catch (error) {
    console.error('❌ Pre-publish checks failed. Please fix issues before versioning.');
    process.exit(1);
  }
  
  bumpVersion(versionType, prereleaseId);
}

if (require.main === module) {
  main();
}

module.exports = { bumpVersion, validateGitStatus, getCurrentVersion };