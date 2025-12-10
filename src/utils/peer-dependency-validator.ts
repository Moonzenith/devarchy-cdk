/**
 * Peer dependency validation utilities for DevArchy CDK
 * Validates that required peer dependencies are installed and compatible
 */

interface PeerDependency {
  name: string;
  requiredVersion: string;
  description: string;
}

interface ValidationResult {
  isValid: boolean;
  missingDependencies: string[];
  incompatibleVersions: { name: string; required: string; found: string }[];
  errors: string[];
}

/**
 * Required peer dependencies for DevArchy CDK
 */
const REQUIRED_PEER_DEPENDENCIES: PeerDependency[] = [
  {
    name: 'aws-cdk-lib',
    requiredVersion: '^2.0.0',
    description: 'AWS CDK core library'
  },
  {
    name: 'constructs',
    requiredVersion: '^10.0.0',
    description: 'CDK constructs base library'
  }
];

/**
 * Validates that all required peer dependencies are installed and compatible
 * @returns ValidationResult with details about missing or incompatible dependencies
 */
export function validatePeerDependencies(): ValidationResult {
  const result: ValidationResult = {
    isValid: true,
    missingDependencies: [],
    incompatibleVersions: [],
    errors: []
  };

  for (const dependency of REQUIRED_PEER_DEPENDENCIES) {
    try {
      // Try to require the dependency to check if it's installed
      const packageInfo = require(`${dependency.name}/package.json`);
      const installedVersion = packageInfo.version;

      // Basic version compatibility check (simplified)
      if (!isVersionCompatible(installedVersion, dependency.requiredVersion)) {
        result.incompatibleVersions.push({
          name: dependency.name,
          required: dependency.requiredVersion,
          found: installedVersion
        });
        result.isValid = false;
      }
    } catch (error) {
      // Dependency is not installed
      result.missingDependencies.push(dependency.name);
      result.isValid = false;
    }
  }

  // Generate error messages
  if (result.missingDependencies.length > 0) {
    result.errors.push(createMissingDependenciesError(result.missingDependencies));
  }

  if (result.incompatibleVersions.length > 0) {
    result.errors.push(createIncompatibleVersionsError(result.incompatibleVersions));
  }

  return result;
}

/**
 * Validates peer dependencies and throws an error if validation fails
 * This is the main function that should be called during package initialization
 */
export function validatePeerDependenciesOrThrow(): void {
  const validation = validatePeerDependencies();
  
  if (!validation.isValid) {
    const errorMessage = [
      '❌ DevArchy CDK Peer Dependencies Error',
      '',
      ...validation.errors,
      '',
      '📖 For more information, visit: https://github.com/diegotorres0303/devarchy-cdk#installation'
    ].join('\n');

    throw new Error(errorMessage);
  }
}

/**
 * Simple version compatibility check
 * This is a basic implementation - in production you might want to use semver library
 */
function isVersionCompatible(installedVersion: string, requiredVersion: string): boolean {
  // Remove the caret (^) from required version for basic comparison
  const cleanRequired = requiredVersion.replace(/^\^/, '');
  const [reqMajor, reqMinor = '0', reqPatch = '0'] = cleanRequired.split('.').map(Number);
  const [instMajor, instMinor = '0', instPatch = '0'] = installedVersion.split('.').map(Number);

  // For caret ranges (^), major version must match and minor.patch must be >= required
  if (requiredVersion.startsWith('^')) {
    if (instMajor !== reqMajor) return false;
    if (instMinor < reqMinor) return false;
    if (instMinor === reqMinor && instPatch < reqPatch) return false;
    return true;
  }

  // Exact version match (simplified)
  return installedVersion === cleanRequired;
}

/**
 * Creates a detailed error message for missing dependencies
 */
function createMissingDependenciesError(missingDeps: string[]): string {
  const installCommand = `npm install ${missingDeps.join(' ')}`;
  const yarnCommand = `yarn add ${missingDeps.join(' ')}`;
  const pnpmCommand = `pnpm add ${missingDeps.join(' ')}`;

  return [
    `🚫 Missing required peer dependencies: ${missingDeps.join(', ')}`,
    '',
    '💡 To fix this, install the missing dependencies:',
    '',
    '   Using npm:',
    `   ${installCommand}`,
    '',
    '   Using yarn:',
    `   ${yarnCommand}`,
    '',
    '   Using pnpm:',
    `   ${pnpmCommand}`,
    '',
    '⚠️  These are peer dependencies, which means your project needs to provide them.',
    '   This ensures version compatibility and avoids conflicts.'
  ].join('\n');
}

/**
 * Creates a detailed error message for incompatible versions
 */
function createIncompatibleVersionsError(incompatibleVersions: { name: string; required: string; found: string }[]): string {
  const versionDetails = incompatibleVersions
    .map(({ name, required, found }) => `   • ${name}: found ${found}, required ${required}`)
    .join('\n');

  const upgradeCommands = incompatibleVersions
    .map(({ name, required }) => `${name}@${required}`)
    .join(' ');

  return [
    '🔄 Incompatible peer dependency versions found:',
    '',
    versionDetails,
    '',
    '💡 To fix this, upgrade to compatible versions:',
    '',
    '   Using npm:',
    `   npm install ${upgradeCommands}`,
    '',
    '   Using yarn:',
    `   yarn add ${upgradeCommands}`,
    '',
    '   Using pnpm:',
    `   pnpm add ${upgradeCommands}`
  ].join('\n');
}

/**
 * Gets the current Node.js version for validation
 */
export function getCurrentNodeVersion(): string {
  return process.version;
}

/**
 * Validates Node.js version compatibility
 */
export function validateNodeVersion(): { isValid: boolean; error?: string } {
  const currentVersion = getCurrentNodeVersion();
  const requiredVersion = '18.0.0';
  
  // Extract major version number
  const currentMajor = parseInt(currentVersion.replace('v', '').split('.')[0]);
  const requiredMajor = parseInt(requiredVersion.split('.')[0]);
  
  if (currentMajor < requiredMajor) {
    return {
      isValid: false,
      error: [
        `❌ Node.js version ${currentVersion} is not supported.`,
        `📋 DevArchy CDK requires Node.js >= ${requiredVersion}`,
        '',
        '💡 Please upgrade your Node.js version:',
        '   • Visit https://nodejs.org to download the latest LTS version',
        '   • Or use a version manager like nvm, fnm, or volta',
        '',
        '🔍 Current LTS versions:',
        '   • Node.js 18.x (Active LTS)',
        '   • Node.js 20.x (Current)'
      ].join('\n')
    };
  }
  
  return { isValid: true };
}