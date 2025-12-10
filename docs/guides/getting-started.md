# Getting Started with DevArchy CDK

Welcome to DevArchy CDK! This guide will help you get up and running with simplified AWS infrastructure in minutes.

## Prerequisites

Before you begin, make sure you have:

- **Node.js** version 14.x or higher
- **npm** or **yarn** package manager
- **AWS Account** with appropriate permissions
- **AWS CLI** configured with credentials
- **AWS CDK** version 2.0.0 or higher

### Installing AWS CDK

If you haven't installed AWS CDK yet:

```bash
npm install -g aws-cdk
```

Verify the installation:

```bash
cdk --version
```

### Configuring AWS Credentials

Configure your AWS credentials using the AWS CLI:

```bash
aws configure
```

You'll need to provide:
- AWS Access Key ID
- AWS Secret Access Key
- Default region (e.g., `us-east-1`)
- Default output format (e.g., `json`)

## Installation

Create a new CDK project or use an existing one:

```bash
mkdir my-serverless-app
cd my-serverless-app
cdk init app --language typescript
```

Install DevArchy CDK:

```bash
npm install devarchy-cdk aws-cdk-lib constructs
```

## Your First Project: Simple REST API

Let's build a simple REST API with Lambda and DynamoDB that manages a list of tasks.

### Step 1: Create the Stack

Open `lib/my-serverless-app-stack.ts` and replace the contents with:

```typescript
import { Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { RestApiConstruct, FunctionConstruct, DynamoConstruct } from 'devarchy-cdk';

export class MyServerlessAppStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // Create a DynamoDB table for tasks
    const tasksTable = new DynamoConstruct(this, 'TasksTable');
    tasksTable.addKeys('taskId');

    // Create a REST API
    const api = new RestApiConstruct(this, 'TasksApi');
    api.cors();

    // Add a health check endpoint
    api.get('/health', {
      json: { status: 'healthy', timestamp: Date.now() }
    });

    // Get all tasks
    api.get('/tasks').dynamodb(tasksTable.table);

    // Get a specific task
    api.get('/tasks/{taskId}').dynamodb(tasksTable.table);

    // Create a new task
    api.post('/tasks').dynamodb(tasksTable.table);

    // Delete a task
    api.delete('/tasks/{taskId}').dynamodb(tasksTable.table);
  }
}
```

### Step 2: Deploy Your Stack

Bootstrap your AWS environment (first time only):

```bash
cdk bootstrap
```

Deploy the stack:

```bash
cdk deploy
```

CDK will show you the changes and ask for confirmation. Type `y` to proceed.

### Step 3: Test Your API

After deployment, CDK will output your API endpoint URL. It will look something like:

```
Outputs:
MyServerlessAppStack.TasksApiEndpoint = https://api.example.invalid/prod/
```

Test the health endpoint:

```bash
curl https://your-api-endpoint/prod/health
```

Create a task:

```bash
curl -X POST https://your-api-endpoint/prod/tasks \
  -H "Content-Type: application/json" \
  -d '{"taskId": "task-1", "title": "Learn DevArchy CDK", "completed": false}'
```

Get all tasks:

```bash
curl https://your-api-endpoint/prod/tasks
```

Get a specific task:

```bash
curl https://your-api-endpoint/prod/tasks/task-1
```

Delete a task:

```bash
curl -X DELETE https://your-api-endpoint/prod/tasks/task-1
```

## Adding Custom Lambda Logic

The direct DynamoDB integration is great for simple CRUD operations, but sometimes you need custom logic. Let's add a Lambda function to validate tasks before creation.

### Step 1: Create Lambda Handler

Create a directory for your Lambda code:

```bash
mkdir -p lambda
```

Create `lambda/create-task.ts`:

```typescript
export async function handler(event: any) {
  const body = JSON.parse(event.body);
  
  // Validate the task
  if (!body.taskId || !body.title) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'taskId and title are required' })
    };
  }
  
  if (body.title.length < 3) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'title must be at least 3 characters' })
    };
  }
  
  // Add timestamp
  const task = {
    ...body,
    createdAt: new Date().toISOString(),
    completed: body.completed || false
  };
  
  // Save to DynamoDB
  const AWS = require('aws-sdk');
  const dynamodb = new AWS.DynamoDB.DocumentClient();
  
  await dynamodb.put({
    TableName: process.env.TABLE_NAME,
    Item: task
  }).promise();
  
  return {
    statusCode: 201,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task)
  };
}
```

### Step 2: Update Your Stack

Replace the POST endpoint in your stack:

```typescript
import { Duration } from 'aws-cdk-lib';

// ... existing code ...

// Replace the POST endpoint with custom Lambda
const createTaskFn = new FunctionConstruct(this, 'CreateTask');
createTaskFn.code('./lambda/create-task', {
  env: { TABLE_NAME: tasksTable.table.tableName },
  timeout: Duration.seconds(30),
  access: [
    (lambda) => tasksTable.table.grantWriteData(lambda.handlerFn)
  ]
});

api.post('/tasks', createTaskFn.handlerFn);
```

### Step 3: Redeploy

```bash
cdk deploy
```

Now your POST endpoint includes validation logic!

## Adding Real-Time Updates with DynamoDB Streams

Let's add a Lambda function that sends notifications whenever a task is created or updated.

### Step 1: Create Notification Handler

Create `lambda/notify-task-change.ts`:

```typescript
export async function handler(event: any) {
  for (const record of event.Records) {
    const eventName = record.eventName;
    const taskId = record.dynamodb.Keys.taskId.S;
    
    if (eventName === 'INSERT') {
      const newTask = record.dynamodb.NewImage;
      console.log(`New task created: ${taskId}`, newTask);
      // Send notification (email, SNS, etc.)
    } else if (eventName === 'MODIFY') {
      const newTask = record.dynamodb.NewImage;
      const oldTask = record.dynamodb.OldImage;
      console.log(`Task updated: ${taskId}`, { old: oldTask, new: newTask });
      // Send update notification
    } else if (eventName === 'REMOVE') {
      console.log(`Task deleted: ${taskId}`);
      // Send deletion notification
    }
  }
}
```

### Step 2: Add Stream Handler to Stack

```typescript
// Add after creating the table
const notifyFn = new FunctionConstruct(this, 'NotifyTaskChange');
notifyFn.code('./lambda/notify-task-change');
notifyFn.trigger(tasksTable.table);
```

### Step 3: Deploy

```bash
cdk deploy
```

Now every change to your tasks table will trigger the notification Lambda!

## Project Structure

A typical DevArchy CDK project looks like this:

```
my-serverless-app/
├── bin/
│   └── my-serverless-app.ts      # CDK app entry point
├── lib/
│   └── my-serverless-app-stack.ts # Your stack definition
├── lambda/
│   ├── create-task.ts             # Lambda handlers
│   └── notify-task-change.ts
├── test/
│   └── my-serverless-app.test.ts  # Tests
├── cdk.json                       # CDK configuration
├── package.json
└── tsconfig.json
```

## Common CDK Commands

- `cdk synth` - Synthesize CloudFormation template
- `cdk diff` - Compare deployed stack with current state
- `cdk deploy` - Deploy stack to AWS
- `cdk destroy` - Remove all resources
- `cdk ls` - List all stacks in the app
- `cdk docs` - Open CDK documentation

## Next Steps

Now that you have a working API, you can:

1. **Add Authentication** - Use CognitoConstruct to add user authentication
2. **Deploy a Frontend** - Use WebAppConstruct to host a static website
3. **Add More Endpoints** - Expand your API with more routes and logic
4. **Implement GraphQL** - Use GraphQlApiConstruct for a GraphQL API
5. **Add WebSockets** - Use WebSocketApiConstruct for real-time features

Check out these resources:

- [API Documentation](../api/) - Detailed API reference for all constructs
- [Best Practices](./best-practices.md) - Security, performance, and cost optimization tips
- [Examples](../../examples/) - Complete working examples
- [Troubleshooting](../troubleshooting.md) - Common issues and solutions

## Getting Help

If you run into issues:

1. Check the [Troubleshooting Guide](../troubleshooting.md)
2. Review the [API Documentation](../api/)
3. Look at the [Examples](../../examples/)
4. Open an issue on [GitHub](https://github.com/diegotorres0303/devarchy-cdk/issues)

Happy building! 🚀
