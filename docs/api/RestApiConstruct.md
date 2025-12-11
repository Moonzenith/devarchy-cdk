# RestApiConstruct

Simplified API Gateway REST API wrapper that makes it easy to create RESTful APIs with Lambda functions, direct DynamoDB integration, SQS integration, and more.

## Overview

`RestApiConstruct` provides a fluent API for creating REST APIs with support for multiple integration types, CORS configuration, authorization, and resource access management.

## Constructor

```typescript
constructor(scope: Construct, id: string)
```

### Parameters

- `scope` - The parent construct
- `id` - Unique identifier for this construct

### Example

```typescript
import { RestApiConstruct } from 'devarchy-cdk';

const api = new RestApiConstruct(this, 'MyApi');
```

## Methods

### cors()

Enable CORS for the API.

```typescript
cors(options?: ApiGateway.CorsOptions): RestApiConstruct
```

#### Parameters

- `options` - Optional CORS configuration. If not provided, uses permissive defaults:
  - `allowOrigins`: All origins (`*`)
  - `allowMethods`: All methods
  - `allowHeaders`: Common headers including Authorization
  - `allowCredentials`: true

#### Returns

`RestApiConstruct` - Returns this for chaining

#### Examples

**Default CORS:**

```typescript
const api = new RestApiConstruct(this, 'MyApi');
api.cors();
```

**Custom CORS:**

```typescript
api.cors({
  allowOrigins: ['https://example.com'],
  allowMethods: ['GET', 'POST'],
  allowHeaders: ['Content-Type', 'Authorization']
});
```

### authorizer()

Create a Lambda authorizer for the API.

```typescript
authorizer(name: string, handlerCode: string): RestApiConstruct
```

#### Parameters

- `name` - Authorizer name
- `handlerCode` - Lambda function code as string, local path, or S3 URL

#### Returns

`RestApiConstruct` - Returns this for chaining

#### Behavior

- Creates a REQUEST authorizer
- Uses Authorization header and allow query parameter as identity sources
- Applies to all subsequent route definitions until a new authorizer is set

#### Example

```typescript
const api = new RestApiConstruct(this, 'MyApi');

api.authorizer('jwt-auth', `async (event) => {
  const token = event.headers.Authorization;
  
  // Validate token logic here
  const isValid = validateToken(token);
  
  if (!isValid) {
    throw new Error('Unauthorized');
  }
  
  return {
    principalId: 'user-id',
    policyDocument: {
      Version: '2012-10-17',
      Statement: [{
        Action: 'execute-api:Invoke',
        Effect: 'Allow',
        Resource: event.methodArn
      }]
    }
  };
}`);

// All routes after this will use the authorizer
api.get('/protected', './lambda/handler');
```

### HTTP Methods

Create API endpoints with various HTTP methods.

```typescript
get(path: string, handlerCode?: string | Function | Object, options?: FunctionOptions)
post(path: string, handlerCode?: string | Function | Object, options?: FunctionOptions)
put(path: string, handlerCode: string | Function | Object, options?: FunctionOptions)
patch(path: string, handlerCode?: string | Function | Object, options?: FunctionOptions)
delete(path: string, handlerCode?: string | Function | Object, options?: FunctionOptions)
options(path: string, handlerCode?: string | Function | Object, options?: FunctionOptions)
head(path: string, handlerCode?: string | Function | Object, options?: FunctionOptions)
```

#### Parameters

- `path` - API path (e.g., `/users`, `/users/{userId}`)
- `handlerCode` - Can be:
  - Lambda function code (string or Function)
  - HTTP URL for HTTP proxy integration
  - Mock response object `{ json: {...}, xml: '...', html: '...' }`
  - Omitted to use integration methods (`.dynamodb()`, `.sqs()`, `.fn()`)
- `options` - Optional FunctionOptions for Lambda integrations

#### Returns

Integration object with methods (when handlerCode is omitted):
- `.dynamodb(table, options?)` - Direct DynamoDB integration
- `.sqs(queue, options?)` - SQS integration
- `.fn(handler)` - Lambda integration

#### Examples

**Lambda Integration (Inline):**

```typescript
api.get('/users', `async (event) => {
  return {
    statusCode: 200,
    body: JSON.stringify({ users: [] })
  };
}`);
```

**Lambda Integration (Local File):**

```typescript
api.post('/users', './lambda/create-user', {
  timeout: Duration.seconds(30),
  env: { TABLE_NAME: 'users' }
});
```

**Lambda Integration (Using FunctionConstruct):**

```typescript
const getUsersFn = new FunctionConstruct(this, 'GetUsers');
getUsersFn.code('./lambda/get-users');

api.get('/users').fn(getUsersFn);  // Pass FunctionConstruct directly
```

**HTTP Proxy:**

```typescript
api.get('/external', 'https://api.example.com/data');
```

**Mock Response (for fast prototyping):**

Mock integrations support JSON, XML, and HTML responses:

```typescript
// JSON mock
api.get('/health', {
  json: { status: 'healthy', timestamp: Date.now() }
});

// HTML mock
api.get('/page', {
  html: '<html><body><h1>Hello World</h1></body></html>'
});

// XML mock
api.get('/data', {
  xml: '<data><status>ok</status></data>'
});

// Multiple content types (API Gateway selects based on Accept header)
api.get('/health', {
  json: { status: 'healthy', timestamp: Date.now() },
  xml: '<status>healthy</status>',
  html: '<h1>Healthy</h1>'
});
```

**Path Parameters:**

```typescript
api.get('/users/{userId}', `async (event) => {
  const userId = event.pathParameters.userId;
  return {
    statusCode: 200,
    body: JSON.stringify({ userId })
  };
}`);
```

### readFrom()

Grant the last created Lambda function read access to a resource.

```typescript
readFrom(construct: Construct): RestApiConstruct
```

#### Parameters

- `construct` - Resource to grant read access to (currently supports DynamoDB tables)

#### Returns

`RestApiConstruct` - Returns this for chaining

#### Example

```typescript
const table = new DynamoConstruct(this, 'UsersTable');
table.addKeys('userId');

const api = new RestApiConstruct(this, 'MyApi');
api.get('/users/{userId}', './lambda/get-user')
  .readFrom(table.table);
```

### writeTo()

Grant the last created Lambda function write access to a resource.

```typescript
writeTo(construct: Construct): RestApiConstruct
```

#### Parameters

- `construct` - Resource to grant write access to (currently supports DynamoDB tables)

#### Returns

`RestApiConstruct` - Returns this for chaining

#### Example

```typescript
const table = new DynamoConstruct(this, 'UsersTable');
table.addKeys('userId');

const api = new RestApiConstruct(this, 'MyApi');
api.post('/users', './lambda/create-user')
  .writeTo(table.table);
```

## Integration Methods

### DynamoDB Integration

Direct API Gateway to DynamoDB integration without Lambda.

```typescript
.dynamodb(table: Dynamo.Table, options?: {
  access?: Function[],
  requestTemplates?: { [contentType: string]: string },
  integrationResponses?: Array<{
    statusCode: string,
    responseTemplates: { [contentType: string]: string }
  }>
})
```

#### ⚠️ Important: IAM Permissions Required

**The `access` parameter is required** for DynamoDB integrations to work properly. Without it, you'll get `AccessDeniedException` errors because API Gateway won't have permission to access your DynamoDB table.

#### Automatic Action Mapping

The integration automatically selects the appropriate DynamoDB action based on HTTP method and path:

- `GET /items` → Scan
- `GET /items/{partitionKey}` → Query
- `GET /items/{partitionKey}/{sortKey}` → GetItem
- `POST /items` → PutItem
- `PUT /items` → PutItem
- `DELETE /items/{partitionKey}/{sortKey}` → DeleteItem
- `PATCH /items` → UpdateItem

#### Examples

**Simple CRUD with Required Permissions:**

```typescript
import { IGrantable } from 'aws-cdk-lib/aws-iam';

const table = new DynamoConstruct(this, 'UsersTable');
table.addKeys('userId');

const api = new RestApiConstruct(this, 'MyApi');
api.cors();

// List all users (Scan) - requires read permissions
api.get('/users').dynamodb(table.table, {
  access: [
    (role: IGrantable) => table.table!.grantReadData(role)
  ]
});

// Get specific user (GetItem) - requires read permissions
api.get('/users/{userId}').dynamodb(table.table, {
  access: [
    (role: IGrantable) => table.table!.grantReadData(role)
  ]
});

// Create user (PutItem) - requires write permissions
api.post('/users').dynamodb(table.table, {
  access: [
    (role: IGrantable) => table.table!.grantWriteData(role)
  ]
});

// Update user (UpdateItem) - requires write permissions
api.patch('/users').dynamodb(table.table, {
  access: [
    (role: IGrantable) => table.table!.grantWriteData(role)
  ]
});

// Delete user (DeleteItem) - requires write permissions
api.delete('/users/{userId}').dynamodb(table.table, {
  access: [
    (role: IGrantable) => table.table!.grantWriteData(role)
  ]
});
```

**With Sort Key:**

```typescript
const table = new DynamoConstruct(this, 'OrdersTable');
table.addKeys('customerId', 'orderId');

const api = new RestApiConstruct(this, 'MyApi');

// Query orders for a customer - requires read permissions
api.get('/orders/{customerId}').dynamodb(table.table, {
  access: [
    (role: IGrantable) => table.table!.grantReadData(role)
  ]
});

// Get specific order - requires read permissions
api.get('/orders/{customerId}/{orderId}').dynamodb(table.table, {
  access: [
    (role: IGrantable) => table.table!.grantReadData(role)
  ]
});

// Create order - requires write permissions
api.post('/orders').dynamodb(table.table, {
  access: [
    (role: IGrantable) => table.table!.grantWriteData(role)
  ]
});
```

#### Permission Types

Use the appropriate permission method based on your operation:

- **Read operations** (GET): Use `grantReadData(role)`
- **Write operations** (POST, PUT, PATCH, DELETE): Use `grantWriteData(role)`
- **Full access**: Use `grantFullAccess(role)` or `grantReadWriteData(role)`

#### Common Error

If you see this error:
```
AccessDeniedException: User: arn:aws:sts::...:assumed-role/.../BackplaneAssumeRoleSession 
is not authorized to perform: dynamodb:PutItem on resource: arn:aws:dynamodb:...
```

**Solution**: Add the `access` parameter with appropriate permissions:

```typescript
// ❌ This will fail with AccessDeniedException
api.post('/users').dynamodb(table.table);

// ✅ This works correctly
api.post('/users').dynamodb(table.table, {
  access: [
    (role: IGrantable) => table.table!.grantWriteData(role)
  ]
});
```

### SQS Integration

Send API requests directly to SQS queues.

```typescript
.sqs(queue: SQS.Queue, options?: {
  access?: Function[]
})
```

#### Example

```typescript
const queue = new Queue(this, 'TaskQueue');

const api = new RestApiConstruct(this, 'MyApi');
api.post('/tasks').sqs(queue);

// POST /tasks with body: { "task": "process-data" }
// Message is sent to SQS queue
```

### Lambda Function Integration

Use an existing Lambda function or FunctionConstruct.

```typescript
.fn(handlerFn: FunctionConstruct | Lambda.Function)
```

#### Parameters

- `handlerFn` - Either a `FunctionConstruct` instance or a `Lambda.Function`

#### Examples

**With FunctionConstruct:**

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler');

const api = new RestApiConstruct(this, 'MyApi');
api.get('/data').fn(fn);  // Pass FunctionConstruct directly
```

**With Lambda.Function:**

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler');

const api = new RestApiConstruct(this, 'MyApi');
api.get('/data').fn(fn.handlerFn);  // Or pass the underlying Lambda.Function
```

## Properties

### api

```typescript
api: ApiGateway.RestApi
```

The underlying API Gateway REST API.

## Complete Example

```typescript
import { Stack, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { IGrantable } from 'aws-cdk-lib/aws-iam';
import { RestApiConstruct, DynamoConstruct, FunctionConstruct } from 'devarchy-cdk';
import { Queue } from 'aws-cdk-lib/aws-sqs';

export class MyStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);

    // Create resources
    const usersTable = new DynamoConstruct(this, 'UsersTable');
    usersTable.addKeys('userId');

    const ordersTable = new DynamoConstruct(this, 'OrdersTable');
    ordersTable.addKeys('userId', 'orderId');

    const taskQueue = new Queue(this, 'TaskQueue');

    // Create API
    const api = new RestApiConstruct(this, 'MyApi');
    api.cors();

    // Add authorizer
    api.authorizer('auth', './lambda/authorizer');

    // Public endpoints (no auth)
    api.get('/health', { json: { status: 'ok' } });

    // Protected endpoints with Lambda (inline)
    api.post('/users', './lambda/create-user', {
      env: { TABLE_NAME: usersTable.table.tableName },
      access: [
        (lambda) => usersTable.table.grantWriteData(lambda.handlerFn)
      ]
    });

    // Protected endpoints with FunctionConstruct
    const getUserFn = new FunctionConstruct(this, 'GetUser');
    getUserFn.code('./lambda/get-user', {
      env: { TABLE_NAME: usersTable.table.tableName },
      access: [
        (lambda) => usersTable.table.grantReadData(lambda.handlerFn)
      ]
    });
    api.get('/users/{userId}').fn(getUserFn);  // Pass FunctionConstruct

    // Direct DynamoDB integration with proper permissions
    api.get('/orders/{userId}').dynamodb(ordersTable.table, {
      access: [
        (role: IGrantable) => ordersTable.table!.grantReadData(role)
      ]
    });
    
    api.get('/orders/{userId}/{orderId}').dynamodb(ordersTable.table, {
      access: [
        (role: IGrantable) => ordersTable.table!.grantReadData(role)
      ]
    });
    
    api.post('/orders').dynamodb(ordersTable.table, {
      access: [
        (role: IGrantable) => ordersTable.table!.grantWriteData(role)
      ]
    });

    // SQS integration for async tasks
    api.post('/tasks').sqs(taskQueue);

    // HTTP proxy
    api.get('/external-data', 'https://api.example.com/data');
  }
}
```

## Best Practices

1. **Enable CORS early** - Call `cors()` before defining routes
2. **Use authorizers for security** - Protect sensitive endpoints with Lambda authorizers
3. **Leverage direct integrations** - Use DynamoDB and SQS integrations to avoid Lambda costs
4. **Use path parameters** - Define dynamic routes with `{paramName}` syntax
5. **Grant minimal permissions** - Use `readFrom()` and `writeTo()` for specific access
6. **Handle errors** - Return proper HTTP status codes from Lambda functions
7. **Use mock integrations for testing** - Quickly prototype APIs with mock responses (supports JSON, XML, and HTML)
8. **Monitor API usage** - Enable CloudWatch logging and X-Ray tracing

## Response Format

Lambda functions should return responses in this format:

```typescript
{
  statusCode: number,
  headers?: {
    [key: string]: string
  },
  body: string  // JSON.stringify() for objects
}
```

Example:

```typescript
return {
  statusCode: 200,
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ message: 'Success', data: result })
};
```

## Limitations

- Custom request/response templates for DynamoDB integration are limited
- UpdateItem operation for DynamoDB is not fully implemented
- Only REQUEST authorizers are supported (not TOKEN or Cognito)
- WebSocket APIs require WebSocketApiConstruct instead
