# DevArchy CDK

[![npm version](https://badge.fury.io/js/devarchy-cdk.svg)](https://www.npmjs.com/package/devarchy-cdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Simplified AWS CDK constructs for fullstack developers - build cloud infrastructure with minimal AWS knowledge.

## Overview

DevArchy CDK is a library of high-level AWS CDK constructs designed to make cloud infrastructure accessible to fullstack web developers. Instead of wrestling with complex AWS configurations, you can focus on building your application while DevArchy handles the infrastructure complexity.

## Key Features

- **Simplified API**: Intuitive, chainable methods that feel natural to JavaScript/TypeScript developers
- **Sensible Defaults**: Production-ready configurations out of the box
- **Minimal AWS Knowledge Required**: Build serverless applications without being an AWS expert
- **Full CDK Compatibility**: Works seamlessly with standard AWS CDK constructs
- **Type-Safe**: Full TypeScript support with comprehensive type definitions

## Installation

```bash
npm install devarchy-cdk aws-cdk-lib constructs
```

## Quick Start

Here's a simple example that creates a REST API with Lambda and DynamoDB:

```typescript
import { Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { RestApiConstruct, FunctionConstruct, DynamoCostruct } from 'devarchy-cdk';

export class MyStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // Create a DynamoDB table
    const usersTable = new DynamoCostruct(this, 'UsersTable');
    usersTable.addKeys('userId', 'timestamp');

    // Create a REST API
    const api = new RestApiConstruct(this, 'MyApi');
    api.cors();

    // Add endpoints with Lambda handlers
    api
      .get('/users/{userId}', async (event) => {
        // Your handler code
        return { statusCode: 200, body: JSON.stringify({ message: 'Hello' }) };
      })
      .readFrom(usersTable);

    api
      .post('/users', async (event) => {
        // Your handler code
        return { statusCode: 201, body: JSON.stringify({ message: 'Created' }) };
      })
      .writeTo(usersTable);
  }
}
```

## Core Constructs

### FunctionConstruct

Simplified Lambda function creation with support for inline code, local files, or S3 sources.

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code(async (event) => {
  console.log(event);
  return { success: true };
});
```

### DynamoCostruct

Easy DynamoDB table creation with stream support and event handlers.

```typescript
const table = new DynamoCostruct(this, 'MyTable');
table.addKeys('pk', 'sk');

// Add stream handler
table.on('INSERT', async (event) => {
  console.log('New item:', event);
});
```

### RestApiConstruct

Fluent API for creating REST APIs with Lambda integration, CORS, and authorization.

```typescript
const api = new RestApiConstruct(this, 'MyApi');
api
  .cors()
  .authorizer('myAuth', './path/to/authorizer')
  .get('/items', './path/to/handler')
  .post('/items', async (event) => {
    // Inline handler
  });
```

### WebAppConstruct

Deploy static websites with CloudFront CDN and custom domains.

```typescript
const webapp = new WebAppConstruct(this, 'MyWebApp', {
  domainName: 'example.com',
  hostedZoneId: 'Z1234567890ABC',
  certArn: 'arn:aws:acm:...'
});

webapp
  .run('./frontend', 'npm run build')
  .addAssets('./frontend/dist');
```

### GraphQlApiConstruct

Create AppSync GraphQL APIs with resolvers.

```typescript
const api = new GraphQlApiConstruct(this, 'MyGraphQLApi');
api
  .schema('./schema.graphql')
  .query('getUser', userResolver)
  .mutation('createUser', createUserResolver);
```

### WebSocketApiConstruct

Build real-time WebSocket APIs.

```typescript
const wsApi = new WebSocketApiConstruct(this, 'MyWebSocketApi');
wsApi.addRoute('$connect', connectHandler);
wsApi.addRoute('$disconnect', disconnectHandler);
wsApi.addRoute('sendMessage', messageHandler);
```

## Advanced Features

### Lambda Layers

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn
  .createLayer('myLayer', './layers/my-layer')
  .useLayer('myLayer')
  .code('./path/to/handler');
```

### DynamoDB Direct Integration

Skip Lambda and integrate API Gateway directly with DynamoDB:

```typescript
api.get('/users/{userId}').dynamodb(usersTable);
api.post('/users').dynamodb(usersTable);
```

### Event-Driven Architecture

```typescript
const fn1 = new FunctionConstruct(this, 'Function1');
const fn2 = new FunctionConstruct(this, 'Function2');

fn1
  .code(handler1)
  .then(fn2)  // Success destination
  .catch(errorHandler);  // Failure destination

// DynamoDB Streams
fn2.trigger(usersTable);
```

### Lambda@Edge

```typescript
webapp
  .path('/api/*')
  .onViewerRequest(authHandler)
  .onOriginResponse(cacheHandler);
```

## Documentation

- [API Documentation](./docs/api/)
- [Getting Started Guide](./docs/guides/getting-started.md)
- [Best Practices](./docs/guides/best-practices.md)
- [Architecture Overview](./docs/architecture.md)
- [Troubleshooting](./docs/troubleshooting.md)
- [Examples](./examples/)

## Examples

Check out the [examples](./examples/) directory for complete working examples:

- [Simple REST API](./examples/simple-api/) - Basic CRUD API with Lambda and DynamoDB
- [Fullstack Application](./examples/fullstack-app/) - Complete app with frontend, backend, and auth
- [Serverless Backend](./examples/serverless-backend/) - Event-driven architecture with WebSockets

## Requirements

- Node.js >= 14.x
- AWS CDK >= 2.0.0
- An AWS account with appropriate permissions

## Contributing

We welcome contributions! Please see our [Contributing Guide](./CONTRIBUTING.md) for details on how to get started.

## License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

## Support

- [GitHub Issues](https://github.com/diegotorres0303/devarchy-cdk/issues)
- [Discussions](https://github.com/diegotorres0303/devarchy-cdk/discussions)

## Author

Diego Torres

---

Built with ❤️ and ☕ to make AWS accessible to all developers
