# Simple REST API Example

This example demonstrates how to build a complete CRUD REST API using DevArchy CDK constructs. The API manages a simple "users" resource with create, read, and delete operations.

## Architecture

This example uses:
- **RestApiConstruct** - API Gateway REST API with CORS enabled
- **FunctionConstruct** - Lambda functions for business logic
- **DynamoConstruct** - DynamoDB table for data storage

## What's Included

The API provides the following endpoints:

- `GET /config` - Mock endpoint returning API configuration
- `GET /users` - List all users
- `GET /users/{userId}` - Get a specific user
- `POST /users` - Create a new user
- `DELETE /users/{userId}` - Delete a user

Additional features:
- **DynamoDB Stream Handler** - Lambda function that processes table changes in real-time
- **Automated Testing Scripts** - Both bash and Node.js scripts for API testing

## Prerequisites

- AWS CLI configured with credentials
- Node.js 18.x or later
- AWS CDK CLI installed (`npm install -g aws-cdk`)

## Project Structure

```
simple-api/
├── README.md              # This file
├── bin/
│   └── simple-api.ts     # CDK app entry point
├── lib/
│   └── simple-api-stack.ts  # Stack definition
├── functions/             # Lambda function handlers
│   ├── get-users/
│   │   └── index.js
│   ├── get-user/
│   │   └── index.js
│   ├── post-user/
│   │   └── index.js
│   ├── delete-user/
│   │   └── index.js
│   └── dynamo-stream-handler/
│       └── index.js      # DynamoDB stream processor
├── test-api.js           # Node.js API testing script
├── test-api.sh           # Bash API testing script
├── package.json
├── tsconfig.json
└── cdk.json
```

## Getting Started

This example was created using the standard CDK initialization:

```bash
cdk init -l typescript --generate-only
npm install
npm install devarchy-cdk
```

## Installation

1. Navigate to this directory:
```bash
cd examples/simple-api
```

2. Install dependencies:
```bash
npm install
```

## Deployment

1. Bootstrap your AWS environment (first time only):
```bash
npx cdk bootstrap
```

2. Build the TypeScript code:
```bash
npm run build
```

3. Deploy the stack:
```bash
npx cdk deploy
```

4. Note the API endpoint URL from the output:
```
Outputs:
SimpleApiStack.ApiEndpoint = https://api.example.invalid/dev/
SimpleApiStack.TableName = SimpleApiStack-userstable-xxxxx
```

## Testing the API

### Automated Testing Scripts

This example includes two automated testing scripts that test all API endpoints:

**Node.js Script (Recommended):**
```bash
node test-api.js
```

**Bash Script:**
```bash
chmod +x test-api.sh
./test-api.sh
```

Both scripts will:
1. Test the configuration endpoint
2. Create users with dynamic IDs
3. Retrieve users by their actual generated IDs
4. Test deletion and error handling
5. Provide a summary of passed/failed tests

### Manual Testing

You can also test the API manually using curl or any HTTP client:

### Get API configuration (mock endpoint)
```bash
curl https://your-api-endpoint/dev/config
```

### Create a user
```bash
curl -X POST https://your-api-endpoint/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com"}'
```

Response:
```json
{
  "message": "User created successfully",
  "user": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "name": "John Doe",
    "email": "john@example.com",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### List all users
```bash
curl https://your-api-endpoint/dev/users
```

### Get a specific user
```bash
curl https://your-api-endpoint/dev/users/{userId}
```

### Delete a user
```bash
curl -X DELETE https://your-api-endpoint/dev/users/{userId}
```

## Code Walkthrough

### Stack Definition (lib/simple-api-stack.ts)

The stack creates four main components:

1. **DynamoDB Table** - Stores users with `userId` as the partition key and streams enabled
2. **Lambda Functions** - Handle CRUD operations
3. **REST API** - Exposes HTTP endpoints
4. **Stream Handler** - Processes DynamoDB table changes in real-time

Key features demonstrated:
- CORS configuration for browser access
- Mock integration for fast prototyping (`/config` endpoint)
- Lambda integration with local file paths (using `./` prefix)
- DynamoDB streams for real-time data processing
- Automatic IAM permissions and stream access
- Environment variable injection
- Path parameters for resource identification

```typescript
// Create DynamoDB table with streams enabled
const usersTable = new DynamoCostruct(this, 'users-table')
usersTable.addKeys('userId')

// Create REST API with CORS
const api = new RestApiConstruct(this, 'simple-api')
api.cors()

// Mock endpoint - no Lambda needed!
api.get('/config', {
  json: { 
    service: 'simple-api',
    version: '1.0.0',
    endpoints: ['/users', '/users/{userId}']
  }
})

// Lambda function with file path (note the ./ prefix)
const getUsersFn = new FunctionConstruct(this, 'get-users')
getUsersFn.code('./functions/get-users', {
  env: { TABLE_NAME: usersTable.table!.tableName }
})
api.get('/users')?.fn(getUsersFn)
usersTable.table!.grantReadData(getUsersFn.handlerFn)

// DynamoDB Stream Handler for real-time processing
const dynamoStreamHandler = new FunctionConstruct(this, 'dynamo-stream-handler')
dynamoStreamHandler.code('./functions/dynamo-stream-handler')
dynamoStreamHandler.trigger(usersTable.table!)
```

### Lambda Handlers (functions/)

Each Lambda function follows a simple pattern:
1. Parse the incoming event
2. Interact with DynamoDB using AWS SDK v3
3. Return a properly formatted HTTP response

The handlers demonstrate:
- DynamoDB operations (get, put, scan, delete)
- Error handling with proper HTTP status codes
- Input validation
- Response formatting with headers

## Cleanup

To avoid ongoing AWS charges, destroy the stack when done:

```bash
npx cdk destroy
```

## Key Concepts

### File Path Prefixes

**Important:** Always use `./` prefix for local file paths to distinguish from inline code:

```typescript
// ✅ Correct - references local file
getUsersFn.code('./functions/get-users', options)

// ❌ Incorrect - treated as inline code
getUsersFn.code('functions/get-users', options)
```

### DynamoDB Streams

The DynamoCostruct automatically enables streams with `NEW_AND_OLD_IMAGES` view type. Use the `trigger()` method to connect Lambda handlers:

```typescript
const streamHandler = new FunctionConstruct(this, 'stream-handler')
streamHandler.code('./functions/dynamo-stream-handler')
streamHandler.trigger(usersTable.table!)
```

### Fluent API Pattern

DevArchy CDK uses a fluent API pattern for easy chaining:

```typescript
api.cors()
  .get('/config', { json: { status: 'ok' } })
```

### Mock Integrations

Quickly prototype endpoints without Lambda:

```typescript
api.get('/config', {
  json: { service: 'simple-api', version: '1.0.0' }
})
```

### Environment Variables

Pass configuration to Lambda functions using the `env` option:

```typescript
getUsersFn.code('./functions/get-users', {
  env: { TABLE_NAME: usersTable.table!.tableName }
})
```

## Next Steps

- Add authentication using `api.authorizer()`
- Implement pagination for the list endpoint
- Add update user functionality (PUT endpoint)
- Add input validation middleware
- Set up monitoring and alarms
- Enhance the stream handler to send notifications
- Add more comprehensive error handling
- Implement API versioning

## Learn More

- [RestApiConstruct Documentation](../../docs/api/RestApiConstruct.md)
- [FunctionConstruct Documentation](../../docs/compute/FunctionConstruct.md)
- [DynamoConstruct Documentation](../../docs/database/DynamoConstruct.md)
- [DevArchy CDK GitHub](https://github.com/diegotorres0303/devarchy-cdk)
