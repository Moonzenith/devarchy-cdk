// Validate peer dependencies on package import
import { validatePeerDependenciesOrThrow, validateNodeVersion } from './utils/peer-dependency-validator';

// Perform validation checks
try {
  // Validate Node.js version
  const nodeValidation = validateNodeVersion();
  if (!nodeValidation.isValid && nodeValidation.error) {
    console.warn(nodeValidation.error);
  }
  
  // Validate peer dependencies
  validatePeerDependenciesOrThrow();
} catch (error) {
  // In development/testing environments, we might want to allow bypassing validation
  const bypassValidation = process.env.DEVARCHY_CDK_SKIP_VALIDATION === 'true';
  
  if (!bypassValidation) {
    throw error;
  } else {
    console.warn('⚠️  DevArchy CDK validation bypassed via DEVARCHY_CDK_SKIP_VALIDATION=true');
    console.warn((error as Error).message);
  }
}

// Core API constructs
export { GraphQlApiConstruct } from './api/graphql';
export { RestApiConstruct } from './api/rest';
export { WebSocketApiConstruct } from './api/websockets';

// Authentication constructs
export { AuthConstruct } from './auth';
export { CognitoConstruct } from './auth';

// Compute constructs
export { FunctionConstruct } from './compute/lambda';
export type { FunctionOptions } from './compute/lambda';

// Database constructs
export { DynamoCostruct } from './database/dynamo';
// Note: TinyVectorDBConstruct requires additional dependencies (@langchain/textsplitters, @lancedb/lancedb)
// Import directly from './database/tiny-vector' if needed
// export { TinyVectorDBConstruct } from './database/tiny-vector';

// Storage constructs
export { BucketConstruct, EventType } from './storage';

// Web application constructs
export { WebAppConstruct } from './webapp';
export { WebIDEConstruct } from './web-ide';

// Pipeline constructs
export { PipeConstruct } from './pipeline';

// Utility functions (optional exports for advanced users)
export { validatePeerDependencies, validateNodeVersion } from './utils';

// Re-export commonly used CDK types for convenience
export type { StackProps, Stack } from 'aws-cdk-lib';
export type { Construct } from 'constructs';

