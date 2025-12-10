# FunctionConstruct

Simplified Lambda function wrapper that makes it easy to create and configure AWS Lambda functions with minimal boilerplate.

## Overview

`FunctionConstruct` provides a fluent API for creating Lambda functions from inline code, local files, or S3 buckets. It supports layers, VPC configuration, event sources, and destination handling.

## Constructor

```typescript
constructor(scope: Construct, id: string)
```

### Parameters

- `scope` - The parent construct
- `id` - Unique identifier for this construct

### Example

```typescript
import { FunctionConstruct } from 'devarchy-cdk';

const fn = new FunctionConstruct(this, 'MyFunction');
```

## Methods

### code()

Define the Lambda function code and configuration. **This method creates the Lambda function and must be called last** after all configuration methods (`.then()`, `.catch()`, `.useLayer()`, etc.).

```typescript
code(functionCode: string, options?: FunctionOptions): Lambda.Function
```

#### Parameters

- `functionCode` - Function code as:
  - Inline code string: `"async (event) => { return { statusCode: 200 }; }"`
  - Local file path: `"./path/to/function"`
  - S3 URL: `"s3://bucket-name/path/to/code.zip"`
- `options` - Optional configuration:
  - `name?: string` - Function name
  - `env?: { [key: string]: string }` - Environment variables
  - `timeout?: Duration` - Function timeout (default: 30 seconds)
  - `memorySize?: number` - Memory allocation in MB
  - `runtime?: Lambda.Runtime` - Lambda runtime (default: NODEJS_LATEST)
  - `vpc?: EC2.Vpc | 'default'` - VPC configuration
  - `access?: Function[]` - Array of grant functions for resource access
  - `layers?: { name: string, path: string }[]` - Lambda layers to attach

#### Returns

`Lambda.Function` - The created Lambda function

#### Important: Builder Pattern

`FunctionConstruct` follows a builder pattern. Configuration methods must be called **before** `.code()`:
- `.then()` - Configure success destination (must be before `.code()`)
- `.catch()` - Configure failure destination (must be before `.code()`)
- `.useLayer()` - Add layers (must be before `.code()`)
- `.code()` - **Creates the Lambda function** (call this last)

#### Examples

**Inline Code:**

```typescript
const fn = new FunctionConstruct(this, 'InlineFunction');
fn.code(`async (event) => {
  console.log('Event:', event);
  return { statusCode: 200, body: 'Hello World' };
}`);
```

**Local File:**

```typescript
const fn = new FunctionConstruct(this, 'LocalFunction');
fn.code('./lambda/handler', {
  env: { TABLE_NAME: 'my-table' },
  timeout: Duration.seconds(60),
  memorySize: 512
});
```

**S3 Bucket:**

```typescript
const fn = new FunctionConstruct(this, 'S3Function');
fn.code('s3://my-bucket/lambda-code.zip', {
  runtime: Lambda.Runtime.PYTHON_3_11
});
```

**With VPC:**

```typescript
const fn = new FunctionConstruct(this, 'VpcFunction');
fn.code('./lambda/handler', {
  vpc: 'default',
  timeout: Duration.seconds(30)
});
```

**With Destinations (Builder Pattern):**

```typescript
const successQueue = new Queue(this, 'SuccessQueue');
const errorQueue = new Queue(this, 'ErrorQueue');

const fn = new FunctionConstruct(this, 'MyFunction');
fn.then(successQueue)      // Configure success destination
  .catch(errorQueue)       // Configure failure destination
  .code('./lambda/handler'); // Create function last
```

### handler()

**Deprecated:** Use `code()` instead.

```typescript
handler(functionCode: string, options?: FunctionOptions): Lambda.Function
```

### createLayer()

Create a Lambda layer from local files or S3.

```typescript
createLayer(name: string, path: string): Lambda.LayerVersion
```

#### Parameters

- `name` - Layer name
- `path` - Local path or S3 URL (`s3://bucket/key`)

#### Returns

`Lambda.LayerVersion` - The created layer

#### Example

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.createLayer('my-layer', './layers/dependencies');
fn.code('./lambda/handler');
```

### useLayer()

Use an existing layer by name. **Should be called before `.code()`**.

```typescript
useLayer(name: string): FunctionConstruct
```

#### Parameters

- `name` - Name of the layer to use

#### Returns

`FunctionConstruct` - Returns this for chaining

#### Important

This method configures layers and should be called **before** `.code()` to ensure layers are attached during Lambda function creation.

#### Example

```typescript
// Create layer once
const fn1 = new FunctionConstruct(this, 'Function1');
fn1.createLayer('shared-layer', './layers/common')
   .code('./lambda/handler1');

// Reuse in another function
const fn2 = new FunctionConstruct(this, 'Function2');
fn2.useLayer('shared-layer')  // Configure layer first
   .code('./lambda/handler2'); // Then create function
```

### trigger()

Configure an event source to trigger the Lambda function. **Must be called after `.code()`** because it requires the Lambda function to exist.

```typescript
trigger(construct: Construct, options?: { batchSize?: number, maxConcurrency?: number }): void
```

#### Parameters

- `construct` - Event source construct (DynamoDB Table or SQS Queue)
- `options` - Optional configuration:
  - `batchSize?: number` - Number of records to process per batch
  - `maxConcurrency?: number` - Maximum concurrent executions

#### Supported Event Sources

- DynamoDB Streams
- SQS Queues

#### Important

Unlike `.then()` and `.catch()`, the `.trigger()` method must be called **after** `.code()` because it adds an event source to an existing Lambda function.

#### Examples

**DynamoDB Stream:**

```typescript
const table = new DynamoConstruct(this, 'MyTable');
table.addKeys('id');

const fn = new FunctionConstruct(this, 'StreamHandler');
fn.code(`async (event) => {
  for (const record of event.Records) {
    console.log('DynamoDB Record:', record.dynamodb);
  }
}`);
fn.trigger(table.table);  // Called after .code()
```

**SQS Queue:**

```typescript
const queue = new Queue(this, 'MyQueue');

const fn = new FunctionConstruct(this, 'QueueHandler');
fn.code(`async (event) => {
  for (const record of event.Records) {
    console.log('Message:', record.body);
  }
}`);
fn.trigger(queue, { batchSize: 10, maxConcurrency: 5 });  // Called after .code()
```

### then()

Configure a success destination for the Lambda function. **Must be called before `.code()`**.

```typescript
then(construct: Construct): FunctionConstruct
```

#### Parameters

- `construct` - Destination construct (Lambda Function or SQS Queue)

#### Returns

`FunctionConstruct` - Returns this for chaining

#### Important

This method configures the Lambda destination and must be called **before** `.code()` because destinations need to be set during Lambda function creation.

#### Example

```typescript
const successQueue = new Queue(this, 'SuccessQueue');

const fn = new FunctionConstruct(this, 'MyFunction');
fn.then(successQueue)  // Configure destination first
  .code('./lambda/handler');  // Then create the function
```

### catch()

Configure a failure destination for the Lambda function. **Must be called before `.code()`**.

```typescript
catch(construct: Construct): FunctionConstruct
```

#### Parameters

- `construct` - Destination construct (Lambda Function or SQS Queue)

#### Returns

`FunctionConstruct` - Returns this for chaining

#### Important

This method configures the Lambda destination and must be called **before** `.code()` because destinations need to be set during Lambda function creation.

#### Example

```typescript
const errorQueue = new Queue(this, 'ErrorQueue');

const fn = new FunctionConstruct(this, 'MyFunction');
fn.catch(errorQueue)  // Configure destination first
  .code('./lambda/handler');  // Then create the function
```

### createServiceRole()

Create an IAM service role for the Lambda function.

```typescript
createServiceRole(name: string, servicePrincipal: string): { invokeLambdaRole: IAM.Role, involeLambdaPolicy: IAM.PolicyDocument }
```

#### Parameters

- `name` - Role name
- `servicePrincipal` - Service principal (e.g., 'appsync.amazonaws.com')

#### Returns

Object containing the role and policy document

## Properties

### handlerFn

```typescript
handlerFn: Lambda.Function
```

The underlying AWS Lambda function. Available after calling `code()`.

### arn

```typescript
get arn(): string
```

The ARN of the Lambda function.

### grantPrincipal

```typescript
grantPrincipal: IAM.IPrincipal
```

The IAM principal for granting permissions.

## Integration with Other Constructs

### DynamoDB Integration

Grant read/write access to DynamoDB tables:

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

Use with RestApiConstruct:

```typescript
const api = new RestApiConstruct(this, 'MyApi');
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler');

api.get('/users', fn.handlerFn);
```

### Event-Driven Architecture

Chain functions with destinations (note the order - destinations before code):

```typescript
const notifierFn = new FunctionConstruct(this, 'Notifier');
notifierFn.code('./lambda/notifier');

const processorFn = new FunctionConstruct(this, 'Processor');
processorFn.then(notifierFn)  // Configure destination first
          .code('./lambda/processor');  // Then create function
```

## Complete Example

```typescript
import { Stack } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { FunctionConstruct, DynamoConstruct } from 'devarchy-cdk';
import { Duration } from 'aws-cdk-lib';
import { Queue } from 'aws-cdk-lib/aws-sqs';

export class MyStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);

    // Create DynamoDB table
    const table = new DynamoConstruct(this, 'UsersTable');
    table.addKeys('userId');

    // Create error queue
    const errorQueue = new Queue(this, 'ErrorQueue');

    // Create Lambda with layer and destinations
    const fn = new FunctionConstruct(this, 'UserProcessor');
    fn.createLayer('dependencies', './layers/node-modules')
      .catch(errorQueue)  // Configure destination before .code()
      .code('./lambda/process-user', {
        env: {
          TABLE_NAME: table.table.tableName,
          STAGE: 'production'
        },
        timeout: Duration.seconds(60),
        memorySize: 1024,
        access: [
          (lambda) => table.table.grantReadWriteData(lambda.handlerFn)
        ]
      });

    // Trigger on DynamoDB stream (after .code())
    fn.trigger(table.table);
  }
}
```

## Best Practices

1. **Follow the builder pattern** - Configure destinations (`.then()`, `.catch()`) and layers (`.useLayer()`) **before** calling `.code()`
2. **Add event sources after creation** - Call `.trigger()` **after** `.code()` since it requires an existing Lambda function
3. **Use layers for dependencies** - Keep function code small by using layers for node_modules or shared libraries
4. **Set appropriate timeouts** - Default is 30 seconds; adjust based on your function's needs
5. **Use environment variables** - Pass configuration through env rather than hardcoding
6. **Grant minimal permissions** - Use the `access` option to grant only necessary permissions
7. **Handle errors** - Use `.catch()` to route failures to dead letter queues
8. **Monitor memory usage** - Start with 512MB and adjust based on CloudWatch metrics

## Method Call Order

**Correct order:**
```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.useLayer('my-layer')        // 1. Configure layers
  .then(successQueue)          // 2. Configure success destination
  .catch(errorQueue)           // 3. Configure failure destination
  .code('./lambda/handler');   // 4. Create the function (LAST)

fn.trigger(eventSource);       // 5. Add event sources (AFTER .code())
```

**Incorrect order (will not work):**
```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler')
  .then(successQueue);  // ❌ Too late - function already created
```
