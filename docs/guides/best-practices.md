# Best Practices for DevArchy CDK

This guide covers security, performance, cost optimization, and code organization patterns to help you build production-ready serverless applications with DevArchy CDK.

## Security Best Practices

### 1. Use Least Privilege Access

Always grant the minimum permissions necessary for your Lambda functions to operate.

**Good:**
```typescript
const fn = new FunctionConstruct(this, 'GetUser');
fn.code('./lambda/get-user', {
  access: [
    (lambda) => usersTable.table.grantReadData(lambda.handlerFn)  // Read only
  ]
});
```

**Avoid:**
```typescript
// Don't grant full access when you only need read
fn.code('./lambda/get-user', {
  access: [
    (lambda) => usersTable.table.grantFullAccess(lambda.handlerFn)  // Too permissive
  ]
});
```

### 2. Enable API Authorization

Always protect your APIs with proper authentication and authorization.

```typescript
const api = new RestApiConstruct(this, 'MyApi');

// Add Lambda authorizer
api.authorizer('jwt-auth', `async (event) => {
  const token = event.headers.Authorization;
  
  // Validate JWT token
  const decoded = verifyJWT(token);
  
  if (!decoded) {
    throw new Error('Unauthorized');
  }
  
  return {
    principalId: decoded.userId,
    policyDocument: {
      Version: '2012-10-17',
      Statement: [{
        Action: 'execute-api:Invoke',
        Effect: 'Allow',
        Resource: event.methodArn
      }]
    },
    context: {
      userId: decoded.userId,
      email: decoded.email
    }
  };
}`);

// Public endpoint
api.get('/health', { json: { status: 'ok' } });

// Protected endpoints (all routes after authorizer() are protected)
api.get('/users/{userId}', './lambda/get-user');
api.post('/users', './lambda/create-user');
```

### 3. Validate Input Data

Always validate and sanitize user input in your Lambda functions.

```typescript
export async function handler(event: any) {
  const body = JSON.parse(event.body);
  
  // Validate required fields
  if (!body.email || !body.name) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'email and name are required' })
    };
  }
  
  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(body.email)) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid email format' })
    };
  }
  
  // Sanitize input
  const sanitizedName = body.name.trim().substring(0, 100);
  
  // Process the validated data
  // ...
}
```

### 4. Use Environment Variables for Configuration

Never hardcode sensitive information or configuration values.

**Good:**
```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler', {
  env: {
    TABLE_NAME: usersTable.table.tableName,
    API_KEY_SECRET_ARN: apiKeySecret.secretArn,
    STAGE: 'production'
  }
});
```

**Avoid:**
```typescript
// Don't hardcode values in Lambda code
const TABLE_NAME = 'users-table-prod';  // ❌
const API_KEY = 'REMOVED_EXAMPLE_KEY';  // ❌ Never hardcode secrets
```

### 5. Enable CORS Carefully

Configure CORS to allow only trusted origins in production.

**Development:**
```typescript
api.cors();  // Permissive for development
```

**Production:**
```typescript
api.cors({
  allowOrigins: ['https://yourdomain.com', 'https://app.yourdomain.com'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowHeaders: ['Content-Type', 'Authorization'],
  allowCredentials: true
});
```

### 6. Use VPC for Sensitive Resources

Place Lambda functions in a VPC when accessing private resources.

```typescript
const fn = new FunctionConstruct(this, 'DatabaseFunction');
fn.code('./lambda/handler', {
  vpc: 'default',  // Use default VPC
  timeout: Duration.seconds(30)
});
```

## Performance Best Practices

### 1. Optimize Lambda Memory and Timeout

Start with reasonable defaults and adjust based on CloudWatch metrics.

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler', {
  memorySize: 512,  // Start with 512MB
  timeout: Duration.seconds(30)  // Adjust based on function needs
});
```

**Tips:**
- More memory = more CPU power
- Monitor Lambda duration and memory usage in CloudWatch
- Increase memory if functions are CPU-bound
- Set timeout slightly higher than expected duration

### 2. Use Lambda Layers for Shared Code and Dependencies

Lambda layers solve a critical problem: Lambda functions are zipped individually, so they can't access parent folders or shared code outside their directory. Layers make shared code available at `/opt/` in the Lambda runtime.

**Why Layers?**
- Lambda code is zipped and deployed independently
- Can't use `require('../shared/user.js')` across Lambda functions
- Layers put code in `/opt/` folder, accessible to all functions using that layer

```typescript
// Create layer with shared code
const sharedLayer = new FunctionConstruct(this, 'SharedLayer');
sharedLayer.createLayer('shared-code', './layers/shared');

// Reuse in multiple functions
const fn1 = new FunctionConstruct(this, 'Function1');
fn1.useLayer('shared-code')
   .code('./lambda/handler1');

const fn2 = new FunctionConstruct(this, 'Function2');
fn2.useLayer('shared-code')
   .code('./lambda/handler2');
```

**Layer Structure:**

For shared application code:
```
layers/
└── shared/
    └── nodejs/
        └── node_modules/
            ├── user.js          # Your shared modules
            ├── validation.js
            └── utils.js
```

For npm dependencies:
```
layers/
└── dependencies/
    └── nodejs/
        └── node_modules/
            ├── lodash/
            ├── axios/
            └── ...
```

**Using Shared Code in Lambda:**

```typescript
// In your Lambda function (handler1.js, handler2.js, etc.)
const user = require('/opt/nodejs/node_modules/user.js');
const validation = require('/opt/nodejs/node_modules/validation.js');

// Or if you structure it differently:
const { validateEmail } = require('/opt/nodejs/node_modules/validation');

exports.handler = async (event) => {
  const userData = user.parse(event.body);
  if (!validation.isValid(userData)) {
    return { statusCode: 400, body: 'Invalid data' };
  }
  // Process user...
};
```

**Best Practices for Layers:**

1. **Separate concerns**: Create different layers for dependencies vs shared code
2. **Version carefully**: Updating a layer affects all functions using it
3. **Keep layers focused**: Don't put everything in one layer
4. **Document layer contents**: Make it clear what each layer provides

**Example with Multiple Layers:**

```typescript
// Layer for npm dependencies
const depsLayer = new FunctionConstruct(this, 'DepsLayer');
depsLayer.createLayer('dependencies', './layers/dependencies');

// Layer for shared business logic
const sharedLayer = new FunctionConstruct(this, 'SharedLayer');
sharedLayer.createLayer('shared-code', './layers/shared');

// Use both layers in functions
const createUserFn = new FunctionConstruct(this, 'CreateUser');
createUserFn.useLayer('dependencies')
           .useLayer('shared-code')
           .code('./lambda/create-user');

const updateUserFn = new FunctionConstruct(this, 'UpdateUser');
updateUserFn.useLayer('dependencies')
            .useLayer('shared-code')
            .code('./lambda/update-user');
```

**Shared Code Example:**

```javascript
// layers/shared/nodejs/node_modules/user.js
module.exports = {
  parse: (body) => {
    return JSON.parse(body);
  },
  
  validate: (user) => {
    return user.email && user.name;
  },
  
  sanitize: (user) => {
    return {
      email: user.email.toLowerCase().trim(),
      name: user.name.trim().substring(0, 100)
    };
  }
};
```

```javascript
// lambda/create-user.js
const user = require('/opt/nodejs/node_modules/user');
const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();

exports.handler = async (event) => {
  const userData = user.parse(event.body);
  
  if (!user.validate(userData)) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid user data' })
    };
  }
  
  const sanitized = user.sanitize(userData);
  
  await dynamodb.put({
    TableName: process.env.TABLE_NAME,
    Item: sanitized
  }).promise();
  
  return {
    statusCode: 201,
    body: JSON.stringify(sanitized)
  };
};
```

### 3. Minimize Cold Starts

Reduce Lambda cold start times with these techniques:

```typescript
// Keep functions small and focused
const fn = new FunctionConstruct(this, 'FastFunction');
fn.code('./lambda/handler', {
  memorySize: 1024,  // More memory = faster cold starts
});

// Initialize SDK clients outside handler
// In your Lambda code:
const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();  // Initialize once

export async function handler(event: any) {
  // Use pre-initialized client
  const result = await dynamodb.get({...}).promise();
  return result;
}
```

### 4. Use Direct DynamoDB Integration

Skip Lambda entirely for simple CRUD operations.

```typescript
const api = new RestApiConstruct(this, 'MyApi');

// Direct integration - no Lambda, no cold starts
api.get('/users/{userId}').dynamodb(usersTable.table);
api.post('/users').dynamodb(usersTable.table);
api.delete('/users/{userId}').dynamodb(usersTable.table);
```

**Benefits:**
- Lower latency (no Lambda cold start)
- Lower cost (no Lambda invocation charges)
- Higher throughput

### 5. Implement Caching

Use DAX for DynamoDB caching or CloudFront for API responses.

```typescript
// DynamoDB with DAX
const table = new DynamoConstruct(this, 'CachedTable');
table.addKeys('id');
table.createDax(
  ['subnet-12345', 'subnet-67890'],
  ['sg-abcdef']
);
```

### 6. Batch DynamoDB Stream Processing

Process multiple records per Lambda invocation.

```typescript
const fn = new FunctionConstruct(this, 'StreamProcessor');
fn.code(`async (event) => {
  // Process all records in batch
  const promises = event.Records.map(async (record) => {
    // Process each record
    return processRecord(record);
  });
  
  await Promise.all(promises);
}`);

fn.trigger(table.table, {
  batchSize: 100,  // Process up to 100 records per invocation
  maxConcurrency: 10  // Limit concurrent executions
});
```

## Cost Optimization

### 1. Use Pay-Per-Request Billing

DevArchy CDK uses PAY_PER_REQUEST by default, which is cost-effective for most workloads.

```typescript
// Automatically uses PAY_PER_REQUEST
const table = new DynamoConstruct(this, 'MyTable');
table.addKeys('id');
```

**When to use:**
- Unpredictable traffic patterns
- Low to moderate traffic
- Development and testing environments

### 2. Right-Size Lambda Functions

Don't over-provision Lambda memory.

```typescript
// Start small and scale up based on metrics
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler', {
  memorySize: 256,  // Start with 256MB
  timeout: Duration.seconds(10)  // Keep timeout tight
});
```

**Cost Formula:**
- Cost = (Memory in GB) × (Duration in seconds) × (Price per GB-second)
- Monitor CloudWatch metrics to find optimal memory size

### 3. Use Direct Integrations

Avoid Lambda when possible to reduce costs.

```typescript
// Lambda-based (costs more)
api.post('/users', './lambda/create-user');

// Direct DynamoDB integration (costs less)
api.post('/users').dynamodb(usersTable.table);
```

### 4. Implement Proper Error Handling

Prevent retry storms that can increase costs.

```typescript
const errorQueue = new Queue(this, 'ErrorQueue');

const fn = new FunctionConstruct(this, 'MyFunction');
fn.catch(errorQueue)  // Send failures to DLQ
  .code('./lambda/handler', {
    timeout: Duration.seconds(30)
  });
```

### 5. Clean Up Unused Resources

Regularly review and remove unused stacks and resources.

```bash
# List all stacks
cdk ls

# Destroy unused stacks
cdk destroy UnusedStack
```

### 6. Monitor Costs

Set up billing alerts and monitor usage.

```typescript
// Add tags for cost allocation
const table = new DynamoConstruct(this, 'MyTable');
Tags.of(table).add('Environment', 'production');
Tags.of(table).add('Project', 'my-app');
Tags.of(table).add('CostCenter', 'engineering');
```

## Code Organization Patterns

### 1. Organize by Feature

Structure your code by feature rather than by resource type.

```
lib/
├── users/
│   ├── users-stack.ts
│   ├── users-api.ts
│   └── users-table.ts
├── orders/
│   ├── orders-stack.ts
│   ├── orders-api.ts
│   └── orders-table.ts
└── shared/
    ├── auth.ts
    └── monitoring.ts
```

### 2. Create Reusable Constructs

Extract common patterns into reusable constructs.

```typescript
// lib/shared/crud-api.ts
export class CrudApiConstruct extends Construct {
  constructor(scope: Construct, id: string, tableName: string) {
    super(scope, id);
    
    const table = new DynamoConstruct(this, 'Table');
    table.addKeys('id');
    
    const api = new RestApiConstruct(this, 'Api');
    api.cors();
    
    api.get(`/${tableName}`).dynamodb(table.table);
    api.get(`/${tableName}/{id}`).dynamodb(table.table);
    api.post(`/${tableName}`).dynamodb(table.table);
    api.delete(`/${tableName}/{id}`).dynamodb(table.table);
  }
}

// Usage
new CrudApiConstruct(this, 'UsersApi', 'users');
new CrudApiConstruct(this, 'OrdersApi', 'orders');
```

### 3. Use Multiple Stacks

Separate concerns into different stacks for better organization and deployment control.

```typescript
// lib/database-stack.ts
export class DatabaseStack extends Stack {
  public readonly usersTable: DynamoConstruct;
  public readonly ordersTable: DynamoConstruct;
  
  constructor(scope: Construct, id: string) {
    super(scope, id);
    
    this.usersTable = new DynamoConstruct(this, 'UsersTable');
    this.usersTable.addKeys('userId');
    
    this.ordersTable = new DynamoConstruct(this, 'OrdersTable');
    this.ordersTable.addKeys('orderId');
  }
}

// lib/api-stack.ts
export class ApiStack extends Stack {
  constructor(scope: Construct, id: string, dbStack: DatabaseStack) {
    super(scope, id);
    
    const api = new RestApiConstruct(this, 'Api');
    api.get('/users/{userId}').dynamodb(dbStack.usersTable.table);
    api.get('/orders/{orderId}').dynamodb(dbStack.ordersTable.table);
  }
}

// bin/app.ts
const app = new App();
const dbStack = new DatabaseStack(app, 'DatabaseStack');
const apiStack = new ApiStack(app, 'ApiStack', dbStack);
```

### 4. Use Configuration Files

Externalize configuration for different environments.

```typescript
// config/dev.ts
export const config = {
  stage: 'dev',
  domainName: 'dev.example.com',
  corsOrigins: ['*'],
  lambdaMemory: 256
};

// config/prod.ts
export const config = {
  stage: 'prod',
  domainName: 'api.example.com',
  corsOrigins: ['https://example.com'],
  lambdaMemory: 1024
};

// lib/my-stack.ts
import { config } from '../config/dev';  // or prod

const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler', {
  memorySize: config.lambdaMemory,
  env: { STAGE: config.stage }
});
```

### 5. Keep Lambda Handlers Thin

Separate business logic from Lambda handlers.

```
lambda/
├── handlers/
│   ├── create-user.ts      # Thin handler
│   └── get-user.ts
├── services/
│   ├── user-service.ts     # Business logic
│   └── validation.ts

```

```typescript
// lambda/handlers/create-user.ts
import { UserService } from '../services/user-service';

const userService = new UserService();

export async function handler(event: any) {
  try {
    const body = JSON.parse(event.body);
    const user = await userService.createUser(body);
    
    return {
      statusCode: 201,
      body: JSON.stringify(user)
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
}
```

## Testing Best Practices

### 1. Test Infrastructure Code

Write tests for your CDK stacks.

```typescript
// test/my-stack.test.ts
import { Template } from 'aws-cdk-lib/assertions';
import { MyStack } from '../lib/my-stack';
import { App } from 'aws-cdk-lib';

test('Creates DynamoDB Table', () => {
  const app = new App();
  const stack = new MyStack(app, 'TestStack');
  const template = Template.fromStack(stack);
  
  template.hasResourceProperties('AWS::DynamoDB::Table', {
    BillingMode: 'PAY_PER_REQUEST'
  });
});
```

### 2. Test Lambda Functions Locally

Test Lambda functions before deployment.

```typescript
// lambda/__tests__/create-user.test.ts
import { handler } from '../handlers/create-user';

test('Creates user with valid input', async () => {
  const event = {
    body: JSON.stringify({
      userId: 'user-1',
      name: 'John Doe',
      email: 'john@example.com'
    })
  };
  
  const result = await handler(event);
  
  expect(result.statusCode).toBe(201);
  const body = JSON.parse(result.body);
  expect(body.userId).toBe('user-1');
});
```

### 3. Use Mock Integrations for Testing

Quickly test API structure without deploying Lambda functions.

```typescript
const api = new RestApiConstruct(this, 'TestApi');

// Mock responses for testing
api.get('/users', {
  json: [
    { id: '1', name: 'User 1' },
    { id: '2', name: 'User 2' }
  ]
});

api.post('/users', {
  json: { id: '3', name: 'New User' }
});
```

## Monitoring and Observability

### 1. Use CloudWatch Logs

Lambda functions automatically log to CloudWatch.

```typescript
// In your Lambda code
console.log('Processing user:', userId);  // Logged to CloudWatch
console.error('Error occurred:', error);  // Logged as error
```

### 2. Add Custom Metrics

Track custom metrics for your application.

```typescript
// In your Lambda code
const AWS = require('aws-sdk');
const cloudwatch = new AWS.CloudWatch();

await cloudwatch.putMetricData({
  Namespace: 'MyApp',
  MetricData: [{
    MetricName: 'UserCreated',
    Value: 1,
    Unit: 'Count',
    Timestamp: new Date()
  }]
}).promise();
```

### 3. Enable X-Ray Tracing

Add X-Ray tracing for distributed tracing.

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler', {
  tracing: Lambda.Tracing.ACTIVE
});
```

## Summary

Following these best practices will help you build secure, performant, and cost-effective serverless applications with DevArchy CDK:

- **Security**: Use least privilege, validate input, enable authorization
- **Performance**: Optimize Lambda memory, use layers, leverage direct integrations
- **Cost**: Right-size resources, use pay-per-request billing, implement error handling
- **Organization**: Structure by feature, create reusable constructs, use multiple stacks
- **Testing**: Test infrastructure and Lambda code, use mock integrations
- **Monitoring**: Use CloudWatch logs, add custom metrics, enable X-Ray tracing

For more information, check out:
- [Getting Started Guide](./getting-started.md)
- [API Documentation](../api/)
- [Troubleshooting Guide](../troubleshooting.md)
