# DynamoConstruct

Simplified DynamoDB table wrapper that makes it easy to create and configure DynamoDB tables with streams and event handlers.

## Overview

`DynamoConstruct` provides a fluent API for creating DynamoDB tables with automatic stream configuration, DAX caching support, and easy event handler setup.

## Constructor

```typescript
constructor(scope: Construct, id: string)
```

### Parameters

- `scope` - The parent construct
- `id` - Unique identifier for this construct

### Example

```typescript
import { DynamoConstruct } from 'devarchy-cdk';

const table = new DynamoConstruct(this, 'MyTable');
```

## Methods

### addKeys()

Define the partition key and optional sort key for the table.

```typescript
addKeys(partitionKey: string, sortKey?: string): void
```

#### Parameters

- `partitionKey` - Name of the partition key attribute
- `sortKey` - Optional name of the sort key attribute

#### Behavior

- Creates a table with PAY_PER_REQUEST billing mode
- Enables DynamoDB Streams with NEW_AND_OLD_IMAGES view type
- Both keys are created as STRING type attributes
- Outputs the table name as a CloudFormation output

#### Examples

**Partition Key Only:**

```typescript
const table = new DynamoConstruct(this, 'UsersTable');
table.addKeys('userId');
```

**Partition and Sort Key:**

```typescript
const table = new DynamoConstruct(this, 'OrdersTable');
table.addKeys('customerId', 'orderId');
```

### createDax()

Create a DAX (DynamoDB Accelerator) cluster for caching.

```typescript
createDax(subnetIds: string[], securityGroupIds: string[]): void
```

#### Parameters

- `subnetIds` - Array of subnet IDs for the DAX cluster
- `securityGroupIds` - Array of security group IDs

#### Behavior

- Creates a DAX cluster with t3.small nodes
- Sets replication factor to 1
- Creates necessary IAM roles and policies
- Outputs the DAX cluster endpoint URL

#### Example

```typescript
const table = new DynamoConstruct(this, 'CachedTable');
table.addKeys('id');
table.createDax(
  ['subnet-12345', 'subnet-67890'],
  ['sg-abcdef']
);
```

### on()

**⚠️ Deprecated:** Use `FunctionConstruct.trigger()` instead for better flexibility and control.

Create a Lambda function that triggers on DynamoDB stream events.

```typescript
on(eventName: string, handlerCode: string): void
```

#### Parameters

- `eventName` - Name for the event handler (used in function naming)
- `handlerCode` - Lambda function code as string, local path, or S3 URL

#### Behavior

- Creates a FunctionConstruct with the provided handler code
- Automatically configures DynamoDB stream as event source
- Grants stream read permissions to the Lambda function
- Starts reading from TRIM_HORIZON position

#### Why Deprecated?

This method is limited because it:
- Only accepts string handler code
- Doesn't support advanced Lambda configuration (layers, destinations, VPC, custom timeout, etc.)
- Creates the function internally with no control over its configuration

**Recommended Alternative:** Create a FunctionConstruct separately and use its `.trigger()` method:

```typescript
const table = new DynamoConstruct(this, 'MyTable');
table.addKeys('id');

// For advanced configuration, create FunctionConstruct separately
const fn = new FunctionConstruct(this, 'MyHandler');
fn.useLayer('my-layer')
  .catch(errorQueue)
  .code('./lambda/handler', {
    timeout: Duration.seconds(60),
    memorySize: 1024
  });

fn.trigger(table.table);  // Manually attach to stream
```

#### Examples

**Old Way (Deprecated):**

```typescript
const orders = new DynamoConstruct(this, 'UsersTable');
orders.addKeys('userId');

// ❌ Deprecated - limited configuration options
orders.on('userChanged', './lambda/handler');
```

**New Way (Recommended):**

Use FunctionConstruct with `.trigger()` for full control:

```typescript
const orders = new DynamoConstruct(this, 'OrdersTable');
orders.addKeys('orderId');

const errorQueue = new Queue(this, 'ErrorQueue');

// Create function with advanced configuration
const processorFn = new FunctionConstruct(this, 'OrderProcessor');
processorFn
  .useLayer('dependencies')
  .catch(errorQueue)
  .code('./lambda/process-order', {
    timeout: Duration.seconds(60),
    memorySize: 1024,
    env: { TABLE_NAME: orders.table.tableName }
  });

// Manually attach to DynamoDB stream
processorFn.trigger(orders.table);
```

### addIndex()

**Not yet implemented.** Add a Global Secondary Index (GSI) to the table.

```typescript
addIndex(): void
```

### addDax()

**Not yet implemented.** Alternative method for adding DAX.

```typescript
addDax(): void
```

## Properties

### table

```typescript
table?: Dynamo.Table
```

The underlying DynamoDB table. Available after calling `addKeys()`.

### daxCache

```typescript
daxCache?: Dax.CfnCluster
```

The DAX cluster. Available after calling `createDax()`.

## Integration with Other Constructs

### Lambda Integration

Grant Lambda functions access to the table:

```typescript
const table = new DynamoConstruct(this, 'MyTable');
table.addKeys('id');

const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler', {
  env: { TABLE_NAME: table.table.tableName },
  access: [
    (lambda) => table.table.grantReadWriteData(lambda.handlerFn)
  ]
});
```

### API Gateway Integration

Use with RestApiConstruct for direct DynamoDB integration:

```typescript
const table = new DynamoConstruct(this, 'UsersTable');
table.addKeys('userId');

const api = new RestApiConstruct(this, 'MyApi');

// Direct DynamoDB integration (no Lambda)
api.get('/users/{userId}').dynamodb(table.table);
api.post('/users').dynamodb(table.table);
```

### Stream Processing

Process table changes with Lambda using FunctionConstruct:

```typescript
const table = new DynamoConstruct(this, 'EventsTable');
table.addKeys('eventId', 'timestamp');

// Create Lambda to process all changes
const processFn = new FunctionConstruct(this, 'ProcessChanges');
processFn.code(`async (event) => {
  for (const record of event.Records) {
    switch (record.eventName) {
      case 'INSERT':
        console.log('New item:', record.dynamodb.NewImage);
        break;
      case 'MODIFY':
        console.log('Updated item:', record.dynamodb.NewImage);
        console.log('Old item:', record.dynamodb.OldImage);
        break;
      case 'REMOVE':
        console.log('Deleted item:', record.dynamodb.OldImage);
        break;
    }
  }
}`);

// Attach to DynamoDB stream
processFn.trigger(table.table);
```

## Complete Example

```typescript
import { Stack, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { DynamoConstruct, FunctionConstruct, RestApiConstruct } from 'devarchy-cdk';

export class MyStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);

    // Create table with partition and sort key
    const ordersTable = new DynamoConstruct(this, 'OrdersTable');
    ordersTable.addKeys('customerId', 'orderId');

    // Create stream handler for order processing
    const processOrderFn = new FunctionConstruct(this, 'ProcessOrder');
    processOrderFn.code(`async (event) => {
      for (const record of event.Records) {
        if (record.eventName === 'INSERT') {
          const order = record.dynamodb.NewImage;
          console.log('New order received:', order);
          // Process order logic here
        }
      }
    }`);
    processOrderFn.trigger(ordersTable.table);

    // Create stream handler for notifications
    const notifyFn = new FunctionConstruct(this, 'NotifyCustomer');
    notifyFn.code('./lambda/notify-customer');
    notifyFn.trigger(ordersTable.table);

    // Create API for CRUD operations
    const api = new RestApiConstruct(this, 'OrdersApi');
    api.cors();

    // Lambda-based endpoints
    const createOrderFn = new FunctionConstruct(this, 'CreateOrder');
    createOrderFn.code('./lambda/create-order', {
      env: { TABLE_NAME: ordersTable.table.tableName },
      timeout: Duration.seconds(30),
      access: [
        (lambda) => ordersTable.table.grantWriteData(lambda.handlerFn)
      ]
    });

    api.post('/orders', createOrderFn.handlerFn);

    // Direct DynamoDB integration for reads
    api.get('/orders/{customerId}').dynamodb(ordersTable.table);
    api.get('/orders/{customerId}/{orderId}').dynamodb(ordersTable.table);
  }
}
```

## DynamoDB Stream Event Structure

When using the `on()` method, your Lambda function receives events with this structure:

```typescript
{
  Records: [
    {
      eventID: string,
      eventName: 'INSERT' | 'MODIFY' | 'REMOVE',
      eventVersion: string,
      eventSource: 'aws:dynamodb',
      awsRegion: string,
      dynamodb: {
        ApproximateCreationDateTime: number,
        Keys: {
          [key: string]: {
            S?: string,  // String
            N?: string,  // Number
            B?: string,  // Binary
            // ... other DynamoDB types
          }
        },
        NewImage?: {
          // New item attributes (for INSERT and MODIFY)
        },
        OldImage?: {
          // Old item attributes (for MODIFY and REMOVE)
        },
        SequenceNumber: string,
        SizeBytes: number,
        StreamViewType: 'NEW_AND_OLD_IMAGES'
      }
    }
  ]
}
```

## Best Practices

1. **Choose appropriate keys** - Use high-cardinality partition keys to distribute data evenly
2. **Use sort keys for queries** - Sort keys enable efficient range queries
3. **Monitor stream handlers** - DynamoDB streams have a 24-hour retention; ensure handlers process quickly
4. **Handle idempotency** - Stream events may be delivered more than once; design handlers to be idempotent
5. **Use DAX for read-heavy workloads** - DAX provides microsecond latency for frequently accessed data
6. **Batch stream processing** - Process multiple records per Lambda invocation for efficiency
7. **Set appropriate Lambda concurrency** - Limit concurrent executions to avoid overwhelming downstream systems

## Limitations

- Global Secondary Indexes (GSI) are not yet supported via `addIndex()`
- Only STRING type attributes are supported for partition and sort keys
- Billing mode is fixed to PAY_PER_REQUEST
- Stream view type is fixed to NEW_AND_OLD_IMAGES
- DAX replication factor is fixed to 1
