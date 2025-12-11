# DynamoCostruct

Simplified DynamoDB table wrapper that makes it easy to create and configure DynamoDB tables with streams and event handlers.

## Overview

`DynamoCostruct` provides a fluent API for creating DynamoDB tables with automatic stream configuration, DAX caching support, and easy event handler setup.

## Constructor

```typescript
constructor(scope: Construct, id: string)
```

### Parameters

- `scope` - The parent construct
- `id` - Unique identifier for this construct

### Example

```typescript
import { DynamoCostruct } from 'devarchy-cdk';

const table = new DynamoCostruct(this, 'MyTable');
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
const table = new DynamoCostruct(this, 'UsersTable');
table.addKeys('userId');
```

**Partition and Sort Key:**

```typescript
const table = new DynamoCostruct(this, 'OrdersTable');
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
const table = new DynamoCostruct(this, 'CachedTable');
table.addKeys('id');
table.createDax(
  ['subnet-12345', 'subnet-67890'],
  ['sg-abcdef']
);
```

### on()

Create a Lambda function that triggers on DynamoDB stream events with advanced filtering and configuration options.

```typescript
on(eventName: string, handlerFn: FunctionConstruct): this
```

#### Parameters

- `eventName` - Name for the event handler (used in construct naming)
- `handlerFn` - FunctionConstruct instance to use as the event handler

#### Returns

`this` - Returns this for method chaining with `.filter()` and `.withOptions()`

#### Behavior

- Configures DynamoDB stream as event source for the provided Lambda function
- Grants stream read permissions to the Lambda function
- Supports advanced filtering and configuration through method chaining
- Creates unique event source mappings to avoid collisions

#### Method Chaining

The `on()` method supports fluent API chaining with:

- `.filter(pattern)` - Add filter criteria for stream events
- `.withOptions(options)` - Configure batch size and starting position

#### Examples

**Basic Stream Handler:**

```typescript
const table = new DynamoCostruct(this, 'UsersTable');
table.addKeys('userId');

const processFn = new FunctionConstruct(this, 'ProcessUser');
processFn.code('./lambda/process-user');

// Simple stream handler
table.on('userChanged', processFn);
```

**With Filtering:**

```typescript
const table = new DynamoCostruct(this, 'OrdersTable');
table.addKeys('orderId');

const voidProcessorFn = new FunctionConstruct(this, 'VoidProcessor');
voidProcessorFn.code('./lambda/process-void');

// Only process VOID_ONLY records
table
  .filter({
    NewImage: {
      processingMode: { S: ["VOID_ONLY"] }
    }
  })
  .on('voidProcessing', voidProcessorFn);
```

**With Multiple Conditions (AND):**

```typescript
// Filter by multiple conditions
table
  .filter({
    NewImage: {
      processingMode: { S: ["VOID_ONLY"] },
      hasAttachment59: { BOOL: [true] }
    }
  })
  .on('complexProcessing', complexProcessorFn);
```

**With Options:**

```typescript
// Configure batch size and starting position
table
  .withOptions({
    batchSize: 10,
    startingPosition: 'LATEST'
  })
  .on('batchProcessor', batchProcessorFn);
```

**Combined Filtering and Options:**

```typescript
const table = new DynamoCostruct(this, 'EventsTable');
table.addKeys('eventId');

const normalProcessorFn = new FunctionConstruct(this, 'NormalProcessor');
normalProcessorFn.code('./lambda/normal-processing');

const voidProcessorFn = new FunctionConstruct(this, 'VoidProcessor');
voidProcessorFn.code('./lambda/void-processing');

// Normal processing (no VOID or ADJUSTMENT attachments)
table
  .filter({
    NewImage: {
      processingType: { S: ["NORMAL"] }
    }
  })
  .withOptions({
    batchSize: 1,
    startingPosition: 'TRIM_HORIZON'
  })
  .on('normalProcessing', normalProcessorFn);

// VOID processing (filtered)
table
  .filter({
    NewImage: {
      processingType: { S: ["VOID"] }
    }
  })
  .on('voidProcessing', voidProcessorFn);
```

#### Filter Patterns

Filter patterns follow DynamoDB stream event structure:

```typescript
// Filter by event type
.filter({
  eventName: ["INSERT", "MODIFY"]
})

// Filter by attribute values
.filter({
  NewImage: {
    status: { S: ["ACTIVE"] },
    amount: { N: [{ "numeric": [">", 100] }] }
  }
})

// Filter by existence of attributes
.filter({
  NewImage: {
    email: { "exists": true }
  }
})
```

#### Configuration Options

```typescript
interface StreamOptions {
  batchSize?: number;                    // 1-100, default: 1
  startingPosition?: 'LATEST' | 'TRIM_HORIZON';  // default: 'LATEST'
}
```

- `batchSize` - Number of records to process in each batch (1-100)
- `startingPosition` - Where to start reading from the stream
  - `LATEST` - Start with new records only
  - `TRIM_HORIZON` - Start from the oldest available record

#### Advanced Example with Destinations

```typescript
const table = new DynamoCostruct(this, 'OrdersTable');
table.addKeys('customerId', 'orderId');

const successQueue = new Queue(this, 'SuccessQueue');
const errorQueue = new Queue(this, 'ErrorQueue');

// Create processor with destinations
const orderProcessorFn = new FunctionConstruct(this, 'OrderProcessor');
orderProcessorFn
  .then(successQueue)    // Success destination
  .catch(errorQueue)     // Error destination
  .code('./lambda/process-order', {
    timeout: Duration.seconds(60),
    memorySize: 1024
  });

// Set up filtered stream processing
table
  .filter({
    NewImage: {
      status: { S: ["PENDING"] },
      priority: { S: ["HIGH"] }
    }
  })
  .withOptions({
    batchSize: 5,
    startingPosition: 'TRIM_HORIZON'
  })
  .on('highPriorityOrders', orderProcessorFn);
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
const table = new DynamoCostruct(this, 'MyTable');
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
const table = new DynamoCostruct(this, 'UsersTable');
table.addKeys('userId');

const api = new RestApiConstruct(this, 'MyApi');

// Direct DynamoDB integration (no Lambda)
api.get('/users/{userId}').dynamodb(table.table);
api.post('/users').dynamodb(table.table);
```

### Stream Processing

Process table changes with Lambda using FunctionConstruct:

```typescript
const table = new DynamoCostruct(this, 'EventsTable');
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
import { DynamoCostruct, FunctionConstruct, RestApiConstruct } from 'devarchy-cdk';

export class MyStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);

    // Create table with partition and sort key
    const ordersTable = new DynamoCostruct(this, 'OrdersTable');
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
