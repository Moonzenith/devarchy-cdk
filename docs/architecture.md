# Architecture Documentation

This document explains the design principles, architecture, and construct relationships in DevArchy CDK.

## Table of Contents

- [Design Philosophy](#design-philosophy)
- [Architecture Overview](#architecture-overview)
- [Core Constructs](#core-constructs)
- [Construct Relationships](#construct-relationships)
- [Integration Patterns](#integration-patterns)
- [Extension Points](#extension-points)
- [Internal Implementation](#internal-implementation)

## Design Philosophy

DevArchy CDK is built on three core principles:

### 1. Simplicity Over Complexity

Traditional AWS CDK requires deep AWS knowledge and verbose configuration. DevArchy CDK abstracts complexity while maintaining flexibility.

**Traditional CDK:**
```typescript
const fn = new lambda.Function(this, 'MyFunction', {
  runtime: lambda.Runtime.NODEJS_18_X,
  handler: 'index.handler',
  code: lambda.Code.fromAsset('./lambda'),
  environment: { TABLE_NAME: table.tableName },
  timeout: Duration.seconds(30),
  memorySize: 512
});

table.grantReadWriteData(fn);

const api = new apigateway.RestApi(this, 'MyApi');
const resource = api.root.addResource('items');
const integration = new apigateway.LambdaIntegration(fn);
resource.addMethod('GET', integration);
```

**DevArchy CDK:**
```typescript
const table = new DynamoConstruct(this, 'MyTable');
table.addKeys('id');

const api = new RestApiConstruct(this, 'MyApi');
api.get('/items', './lambda/handler')
  .readFrom(table.table);
```

### 2. Fluent, Chainable API

Methods return the construct instance, enabling natural chaining that reads like English.

```typescript
const api = new RestApiConstruct(this, 'MyApi');
api.cors()
   .authorizer('auth', './lambda/auth')
   .get('/users', './lambda/get-users')
   .post('/users', './lambda/create-user')
   .writeTo(usersTable.table);
```

### 3. Sensible Defaults

Production-ready defaults reduce configuration while allowing customization when needed.

- DynamoDB: PAY_PER_REQUEST billing, streams enabled
- Lambda: 512MB memory, 30s timeout, Node.js latest runtime
- API Gateway: CORS-ready, Lambda proxy integration

## Architecture Overview

DevArchy CDK is organized into logical modules, each providing simplified constructs for specific AWS services.

```mermaid
graph TB
    subgraph "DevArchy CDK Library"
        API[API Module]
        Compute[Compute Module]
        Database[Database Module]
        Auth[Auth Module]
        WebApp[WebApp Module]
        Pipeline[Pipeline Module]
    end
    
    subgraph "API Module"
        REST[RestApiConstruct]
        GraphQL[GraphQlApiConstruct]
        WebSocket[WebSocketApiConstruct]
    end
    
    subgraph "Compute Module"
        Lambda[FunctionConstruct]
    end
    
    subgraph "Database Module"
        Dynamo[DynamoConstruct]
        TinyVector[TinyVectorDB]
        TinyGraph[TinyGraphDB]
    end
    
    subgraph "Auth Module"
        Cognito[CognitoConstruct]
    end
    
    subgraph "WebApp Module"
        CloudFront[WebAppConstruct]
    end
    
    API --> Compute
    API --> Database
    API --> Auth
    Compute --> Database
    WebApp --> Compute
```

### Module Structure

```
devarchy-cdk/
├── api/                    # API Gateway constructs
│   ├── rest/              # REST API
│   ├── graphql/           # GraphQL (AppSync)
│   └── websockets/        # WebSocket API
├── compute/               # Compute constructs
│   └── lambda/            # Lambda functions
├── database/              # Database constructs
│   ├── dynamo/            # DynamoDB
│   ├── tiny-vector/       # Vector database
│   └── tiny-graph/        # Graph database
├── auth/                  # Authentication constructs
│   └── cognito/           # Cognito
├── webapp/                # Frontend hosting
│   └── cloudfront/        # CloudFront + S3
├── pipeline/              # CI/CD constructs
└── index.ts               # Main entry point
```

## Core Constructs

### FunctionConstruct

Wraps AWS Lambda with simplified configuration and integration patterns.

```mermaid
graph LR
    FC[FunctionConstruct]
    FC --> Code[Code Source]
    FC --> Layers[Lambda Layers]
    FC --> Dest[Destinations]
    FC --> Triggers[Event Sources]
    
    Code --> Inline[Inline Code]
    Code --> Local[Local Files]
    Code --> S3[S3 Bucket]
    
    Dest --> Success[Success Queue/Function]
    Dest --> Failure[Failure Queue/Function]
    
    Triggers --> DDB[DynamoDB Streams]
    Triggers --> SQS[SQS Queues]
```

**Key Features:**
- Multiple code sources (inline, local, S3)
- Builder pattern for configuration
- Automatic layer management
- Event source integration
- Destination handling

### DynamoConstruct

Simplifies DynamoDB table creation with automatic stream configuration.

```mermaid
graph LR
    DC[DynamoConstruct]
    DC --> Keys[Partition/Sort Keys]
    DC --> Stream[DynamoDB Streams]
    DC --> DAX[DAX Cache]
    DC --> Handlers[Stream Handlers]
    
    Stream --> Lambda[Lambda Triggers]
    Handlers --> Process[Process Changes]
```

**Key Features:**
- Automatic stream enablement
- PAY_PER_REQUEST billing
- DAX caching support
- Stream event handlers
- NEW_AND_OLD_IMAGES view type

### RestApiConstruct

Creates API Gateway REST APIs with multiple integration types.

```mermaid
graph TB
    API[RestApiConstruct]
    API --> CORS[CORS Config]
    API --> Auth[Authorizer]
    API --> Routes[HTTP Routes]
    
    Routes --> Lambda[Lambda Integration]
    Routes --> DDB[DynamoDB Integration]
    Routes --> SQS[SQS Integration]
    Routes --> HTTP[HTTP Proxy]
    Routes --> Mock[Mock Integration]
    
    Lambda --> Perms[Resource Permissions]
    DDB --> Direct[Direct Integration]
```

**Key Features:**
- Fluent route definition
- Multiple integration types
- Lambda authorizers
- CORS configuration
- Resource access management

### WebAppConstruct

Deploys static websites with CloudFront CDN.

```mermaid
graph LR
    WA[WebAppConstruct]
    WA --> S3[S3 Bucket]
    WA --> CF[CloudFront]
    WA --> Domain[Custom Domain]
    WA --> Edge[Lambda@Edge]
    
    CF --> Cache[Caching]
    CF --> SSL[SSL/TLS]
    Edge --> Auth[Authentication]
    Edge --> Transform[Response Transform]
```

**Key Features:**
- Automatic S3 bucket creation
- CloudFront distribution
- Custom domain support
- Lambda@Edge integration
- Build command execution

### GraphQlApiConstruct

Creates AppSync GraphQL APIs.

```mermaid
graph TB
    GQL[GraphQlApiConstruct]
    GQL --> Schema[GraphQL Schema]
    GQL --> Resolvers[Resolvers]
    GQL --> DataSources[Data Sources]
    
    Resolvers --> Query[Queries]
    Resolvers --> Mutation[Mutations]
    Resolvers --> Subscription[Subscriptions]
    
    DataSources --> Lambda[Lambda]
    DataSources --> DDB[DynamoDB]
```

**Key Features:**
- Schema definition
- Lambda resolvers
- DynamoDB resolvers
- Subscription support
- Authorization

### WebSocketApiConstruct

Creates API Gateway WebSocket APIs for real-time communication.

```mermaid
graph LR
    WS[WebSocketApiConstruct]
    WS --> Routes[Routes]
    
    Routes --> Connect[$connect]
    Routes --> Disconnect[$disconnect]
    Routes --> Default[$default]
    Routes --> Custom[Custom Routes]
    
    Connect --> Lambda1[Lambda Handler]
    Disconnect --> Lambda2[Lambda Handler]
    Custom --> Lambda3[Lambda Handler]
```

**Key Features:**
- Route-based handlers
- Connection management
- Message routing
- Lambda integration

## Construct Relationships

### API → Lambda → Database Pattern

The most common pattern: API Gateway triggers Lambda functions that interact with DynamoDB.

```mermaid
sequenceDiagram
    participant Client
    participant API as RestApiConstruct
    participant Lambda as FunctionConstruct
    participant DDB as DynamoConstruct
    
    Client->>API: HTTP Request
    API->>Lambda: Invoke Function
    Lambda->>DDB: Query/Put Item
    DDB-->>Lambda: Response
    Lambda-->>API: Return Result
    API-->>Client: HTTP Response
```

**Implementation:**
```typescript
const table = new DynamoConstruct(this, 'Table');
table.addKeys('id');

const fn = new FunctionConstruct(this, 'Handler');
fn.code('./lambda/handler', {
  env: { TABLE_NAME: table.table.tableName },
  access: [(lambda) => table.table.grantReadWriteData(lambda.handlerFn)]
});

const api = new RestApiConstruct(this, 'Api');
api.get('/items/{id}', fn.handlerFn);
```

### Direct API → Database Integration

Skip Lambda for simple CRUD operations to reduce latency and cost.

```mermaid
sequenceDiagram
    participant Client
    participant API as RestApiConstruct
    participant DDB as DynamoConstruct
    
    Client->>API: HTTP Request
    API->>DDB: Direct DynamoDB Call
    DDB-->>API: Response
    API-->>Client: HTTP Response
```

**Implementation:**
```typescript
const table = new DynamoConstruct(this, 'Table');
table.addKeys('id');

const api = new RestApiConstruct(this, 'Api');
api.get('/items/{id}').dynamodb(table.table);
api.post('/items').dynamodb(table.table);
```

### Event-Driven Architecture

DynamoDB Streams trigger Lambda functions for asynchronous processing.

```mermaid
sequenceDiagram
    participant Client
    participant API as RestApiConstruct
    participant DDB as DynamoConstruct
    participant Stream as DynamoDB Stream
    participant Lambda as FunctionConstruct
    
    Client->>API: Create Item
    API->>DDB: PutItem
    DDB->>Stream: Stream Record
    Stream->>Lambda: Trigger Function
    Lambda->>Lambda: Process Change
```

**Implementation:**
```typescript
const table = new DynamoConstruct(this, 'Table');
table.addKeys('id');

const processFn = new FunctionConstruct(this, 'Processor');
processFn.code('./lambda/process-change');
processFn.trigger(table.table);
```

### Lambda Destinations

Chain Lambda functions with success and failure destinations.

```mermaid
graph LR
    Source[Source Lambda]
    Success[Success Handler]
    Failure[Error Handler]
    
    Source -->|Success| Success
    Source -->|Failure| Failure
```

**Implementation:**
```typescript
const successFn = new FunctionConstruct(this, 'Success');
successFn.code('./lambda/success');

const errorQueue = new Queue(this, 'ErrorQueue');

const sourceFn = new FunctionConstruct(this, 'Source');
sourceFn.then(successFn)
        .catch(errorQueue)
        .code('./lambda/source');
```

## Integration Patterns

### Pattern 1: CRUD API with Lambda

Full control over business logic with Lambda functions.

```typescript
const table = new DynamoConstruct(this, 'UsersTable');
table.addKeys('userId');

const api = new RestApiConstruct(this, 'UsersApi');
api.cors();

// Create
api.post('/users', './lambda/create-user')
   .writeTo(table.table);

// Read
api.get('/users/{userId}', './lambda/get-user')
   .readFrom(table.table);

// Update
api.put('/users/{userId}', './lambda/update-user')
   .writeTo(table.table);

// Delete
api.delete('/users/{userId}', './lambda/delete-user')
   .writeTo(table.table);
```

### Pattern 2: CRUD API with Direct Integration

Minimal latency and cost for simple operations.

```typescript
const table = new DynamoConstruct(this, 'ItemsTable');
table.addKeys('itemId');

const api = new RestApiConstruct(this, 'ItemsApi');
api.cors();

api.get('/items').dynamodb(table.table);
api.get('/items/{itemId}').dynamodb(table.table);
api.post('/items').dynamodb(table.table);
api.delete('/items/{itemId}').dynamodb(table.table);
```

### Pattern 3: Hybrid Approach

Combine direct integration for reads with Lambda for writes.

```typescript
const table = new DynamoConstruct(this, 'ProductsTable');
table.addKeys('productId');

const api = new RestApiConstruct(this, 'ProductsApi');
api.cors();

// Fast reads with direct integration
api.get('/products').dynamodb(table.table);
api.get('/products/{productId}').dynamodb(table.table);

// Complex writes with Lambda (validation, business logic)
api.post('/products', './lambda/create-product')
   .writeTo(table.table);

api.put('/products/{productId}', './lambda/update-product')
   .writeTo(table.table);
```

### Pattern 4: Event-Driven Processing

Asynchronous processing with DynamoDB Streams.

```typescript
const ordersTable = new DynamoConstruct(this, 'OrdersTable');
ordersTable.addKeys('orderId');

// Process orders asynchronously
const processOrderFn = new FunctionConstruct(this, 'ProcessOrder');
processOrderFn.code('./lambda/process-order');
processOrderFn.trigger(ordersTable.table);

// Send notifications
const notifyFn = new FunctionConstruct(this, 'NotifyCustomer');
notifyFn.code('./lambda/notify');
notifyFn.trigger(ordersTable.table);

// API for creating orders
const api = new RestApiConstruct(this, 'OrdersApi');
api.post('/orders').dynamodb(ordersTable.table);
```

### Pattern 5: Fullstack Application

Complete application with frontend, backend, and database.

```typescript
// Database
const usersTable = new DynamoConstruct(this, 'UsersTable');
usersTable.addKeys('userId');

// Backend API
const api = new RestApiConstruct(this, 'Api');
api.cors();
api.get('/users/{userId}').dynamodb(usersTable.table);
api.post('/users', './lambda/create-user')
   .writeTo(usersTable.table);

// Frontend
const webapp = new WebAppConstruct(this, 'WebApp', {
  domainName: 'app.example.com',
  hostedZoneId: 'Z123456',
  certArn: 'arn:aws:acm:...'
});

webapp.run('./frontend', 'npm run build')
      .addAssets('./frontend/dist');
```

## Extension Points

### Custom Constructs

Create reusable constructs by extending DevArchy constructs.

```typescript
export class CrudApiConstruct extends Construct {
  public readonly api: RestApiConstruct;
  public readonly table: DynamoConstruct;
  
  constructor(scope: Construct, id: string, props: {
    tableName: string,
    partitionKey: string
  }) {
    super(scope, id);
    
    this.table = new DynamoConstruct(this, 'Table');
    this.table.addKeys(props.partitionKey);
    
    this.api = new RestApiConstruct(this, 'Api');
    this.api.cors();
    
    const basePath = `/${props.tableName}`;
    this.api.get(basePath).dynamodb(this.table.table);
    this.api.get(`${basePath}/{id}`).dynamodb(this.table.table);
    this.api.post(basePath).dynamodb(this.table.table);
    this.api.delete(`${basePath}/{id}`).dynamodb(this.table.table);
  }
}

// Usage
new CrudApiConstruct(this, 'UsersApi', {
  tableName: 'users',
  partitionKey: 'userId'
});
```

### Middleware Pattern

Add cross-cutting concerns with Lambda layers.

```typescript
// Create middleware layer
const middlewareLayer = new FunctionConstruct(this, 'Middleware');
middlewareLayer.createLayer('middleware', './layers/middleware');

// Use in multiple functions
const fn1 = new FunctionConstruct(this, 'Function1');
fn1.useLayer('middleware')
   .code('./lambda/handler1');

const fn2 = new FunctionConstruct(this, 'Function2');
fn2.useLayer('middleware')
   .code('./lambda/handler2');
```

### Custom Authorizers

Implement authentication strategies.

```typescript
// JWT authorizer
api.authorizer('jwt', './lambda/jwt-authorizer');

// API key authorizer
api.authorizer('apikey', './lambda/apikey-authorizer');

// Custom logic authorizer
api.authorizer('custom', `async (event) => {
  // Your custom logic
  return authPolicy;
}`);
```

## Internal Implementation

### Builder Pattern

Constructs use the builder pattern for fluent configuration.

```typescript
class FunctionConstruct {
  private layers: string[] = [];
  private successDestination?: Construct;
  private failureDestination?: Construct;
  
  useLayer(name: string): FunctionConstruct {
    this.layers.push(name);
    return this;  // Return this for chaining
  }
  
  then(destination: Construct): FunctionConstruct {
    this.successDestination = destination;
    return this;
  }
  
  catch(destination: Construct): FunctionConstruct {
    this.failureDestination = destination;
    return this;
  }
  
  code(source: string, options?: FunctionOptions): Lambda.Function {
    // Create function with accumulated configuration
    const fn = new Lambda.Function(this, 'Function', {
      // ... apply layers, destinations, etc.
    });
    return fn;
  }
}
```

### Resource Registry

Constructs maintain internal registries for shared resources.

```typescript
class RestApiConstruct {
  private static layers: Map<string, Lambda.LayerVersion> = new Map();
  private lastFunction?: FunctionConstruct;
  private currentAuthorizer?: ApiGateway.Authorizer;
  
  get(path: string, handler?: string) {
    // Create Lambda if handler provided
    if (handler) {
      this.lastFunction = new FunctionConstruct(this, `Get${path}`);
      this.lastFunction.code(handler);
    }
    return this;
  }
  
  readFrom(resource: Construct): RestApiConstruct {
    // Grant read access to last created function
    if (this.lastFunction) {
      resource.grantReadData(this.lastFunction.handlerFn);
    }
    return this;
  }
}
```

### Smart Defaults

Constructs apply sensible defaults while allowing overrides.

```typescript
const defaultOptions = {
  memorySize: 512,
  timeout: Duration.seconds(30),
  runtime: Lambda.Runtime.NODEJS_LATEST,
  ...userOptions  // User options override defaults
};
```

## Design Decisions

### Why Fluent API?

Fluent APIs are more readable and reduce boilerplate:

```typescript
// Fluent
api.cors()
   .authorizer('auth', './auth')
   .get('/users', './get-users')
   .readFrom(table);

// vs Traditional
api.enableCors();
const auth = api.createAuthorizer('auth', './auth');
const getUsersFn = api.createFunction('./get-users');
api.addRoute('GET', '/users', getUsersFn);
table.grantReadData(getUsersFn);
```

### Why Builder Pattern for FunctionConstruct?

Configuration order matters for Lambda destinations and layers:

```typescript
// Correct order
fn.useLayer('layer')      // 1. Configure layer
  .then(successQueue)     // 2. Configure destination
  .code('./handler');     // 3. Create function

// This ensures all configuration is applied during function creation
```

### Why Direct DynamoDB Integration?

Reduces cost and latency for simple operations:

- No Lambda cold start
- No Lambda invocation charges
- Lower latency (one less hop)
- Automatic request/response mapping

### Why Automatic Streams?

Enables event-driven architecture by default:

- No manual stream configuration
- NEW_AND_OLD_IMAGES for full change tracking
- Ready for Lambda triggers
- Supports multiple consumers

## Summary

DevArchy CDK's architecture is designed for:

1. **Simplicity**: Minimal code for common patterns
2. **Flexibility**: Escape hatches to underlying CDK constructs
3. **Performance**: Direct integrations and smart defaults
4. **Maintainability**: Clear patterns and reusable constructs
5. **Extensibility**: Easy to build custom constructs

The library abstracts AWS complexity while maintaining the power and flexibility of AWS CDK, making serverless development accessible to all developers.

## Additional Resources

- [Getting Started Guide](./guides/getting-started.md)
- [Best Practices](./guides/best-practices.md)
- [API Documentation](./api/)
- [Examples](../examples/)
