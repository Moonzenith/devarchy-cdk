# Troubleshooting Guide

This guide covers common errors, issues, and solutions when working with DevArchy CDK.

## Table of Contents

- [CDK Deployment Issues](#cdk-deployment-issues)
- [Lambda Function Errors](#lambda-function-errors)
- [API Gateway Issues](#api-gateway-issues)
- [DynamoDB Issues](#dynamodb-issues)
- [Authentication and Authorization](#authentication-and-authorization)
- [Performance Issues](#performance-issues)
- [Debugging Tips](#debugging-tips)

## CDK Deployment Issues

### Error: "This stack uses assets, so the toolkit stack must be deployed"

**Problem:** You haven't bootstrapped your AWS environment for CDK.

**Solution:**
```bash
cdk bootstrap aws://ACCOUNT-ID/REGION
```

Or use the default profile:
```bash
cdk bootstrap
```

---

### Error: "Resource handler returned message: 'Invalid request provided'"

**Problem:** Invalid configuration in your CDK code, often related to resource properties.

**Solution:**
1. Run `cdk synth` to see the generated CloudFormation template
2. Check the CloudFormation console for detailed error messages
3. Verify all required properties are set correctly

```bash
cdk synth > template.yaml
# Review template.yaml for issues
```

---

### Error: "Stack is in UPDATE_ROLLBACK_COMPLETE state"

**Problem:** A previous deployment failed and the stack is in a failed state.

**Solution:**
```bash
# Option 1: Continue with rollback
aws cloudformation continue-update-rollback --stack-name YourStackName

# Option 2: Delete and redeploy
cdk destroy
cdk deploy
```

---

### Error: "No stacks match the name(s)"

**Problem:** Stack name doesn't match what's defined in your CDK app.

**Solution:**
```bash
# List all stacks
cdk ls

# Deploy specific stack
cdk deploy StackName
```

---

### Error: "Cannot find module './lambda/handler'"

**Problem:** Lambda handler file path is incorrect or file doesn't exist.

**Solution:**
1. Verify the file exists at the specified path
2. Check that the path is relative to your CDK project root
3. Ensure the file has the correct extension (.ts, .js)

```typescript
// Correct - relative to project root
fn.code('./lambda/handler');

// Incorrect - absolute path
fn.code('/example-project');  // ❌
```

## Lambda Function Errors

### Error: "Task timed out after X seconds"

**Problem:** Lambda function exceeded its timeout limit.

**Solution:**
Increase the timeout in your function configuration:

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler', {
  timeout: Duration.seconds(60)  // Increase from default 30s
});
```

**Debugging:**
- Check CloudWatch Logs for the function's execution time
- Optimize slow operations (database queries, API calls)
- Consider breaking the function into smaller pieces

---

### Error: "Process exited before completing request"

**Problem:** Lambda function crashed or ran out of memory.

**Solution:**
Increase memory allocation:

```typescript
fn.code('./lambda/handler', {
  memorySize: 1024  // Increase from default 512MB
});
```

**Debugging:**
- Check CloudWatch Logs for memory usage
- Look for "out of memory" errors
- Review the function's memory usage metrics in CloudWatch

---

### Error: "Cannot find module 'aws-sdk'"

**Problem:** Missing dependencies in Lambda deployment package.

**Solution:**

For Node.js runtime, `aws-sdk` is included by default. For other packages:

```bash
# Install dependencies in lambda directory
cd lambda
npm install package-name
cd ..

# Or use Lambda layers
```

Using layers:
```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.createLayer('dependencies', './layers/node-modules')
  .useLayer('dependencies')
  .code('./lambda/handler');
```

---

### Error: "User: arn:aws:sts::xxx:assumed-role/xxx is not authorized to perform: dynamodb:PutItem"

**Problem:** Lambda function doesn't have permission to access DynamoDB.

**Solution:**
Grant the necessary permissions:

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler', {
  access: [
    (lambda) => table.table.grantWriteData(lambda.handlerFn)
  ]
});

// Or use readFrom/writeTo with RestApiConstruct
api.post('/items', './lambda/handler')
  .writeTo(table.table);
```

---

### Error: "Cannot read property 'X' of undefined"

**Problem:** Lambda function received unexpected event structure.

**Solution:**
Add proper error handling and validation:

```typescript
export async function handler(event: any) {
  try {
    // Validate event structure
    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Missing request body' })
      };
    }
    
    const body = JSON.parse(event.body);
    
    // Validate required fields
    if (!body.userId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'userId is required' })
      };
    }
    
    // Process request
    // ...
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
}
```

## API Gateway Issues

### Error: "Missing Authentication Token"

**Problem:** API endpoint doesn't exist or incorrect URL.

**Solution:**
1. Verify the API endpoint URL from CDK output
2. Check that the path matches your route definition
3. Ensure you're using the correct HTTP method

```bash
# Get API endpoint from CDK output
cdk deploy

# Test with correct path
curl https://api.example.invalid/prod/your-path
```

---

### Error: "CORS policy: No 'Access-Control-Allow-Origin' header"

**Problem:** CORS not enabled or misconfigured.

**Solution:**
Enable CORS on your API:

```typescript
const api = new RestApiConstruct(this, 'MyApi');
api.cors();  // Enable with default settings

// Or with custom settings
api.cors({
  allowOrigins: ['https://yourdomain.com'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowHeaders: ['Content-Type', 'Authorization']
});
```

**For Lambda functions**, also return CORS headers:

```typescript
return {
  statusCode: 200,
  headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(data)
};
```

---

### Error: "Execution failed due to configuration error: Malformed Lambda proxy response"

**Problem:** Lambda function returned incorrect response format.

**Solution:**
Ensure Lambda returns proper response structure:

```typescript
// Correct format
return {
  statusCode: 200,
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ message: 'Success' })
};

// Incorrect - missing statusCode
return { message: 'Success' };  // ❌

// Incorrect - body not stringified
return {
  statusCode: 200,
  body: { message: 'Success' }  // ❌ Should be JSON.stringify()
};
```

---

### Error: "Unauthorized" (403)

**Problem:** API authorizer rejected the request.

**Solution:**
1. Check that you're sending the Authorization header
2. Verify the token is valid
3. Review authorizer Lambda logs in CloudWatch

```bash
# Test with authorization header
curl -H "Authorization: Bearer your-token" \
  https://api.example.invalid/prod/endpoint
```

**Debug authorizer:**
```typescript
api.authorizer('auth', `async (event) => {
  console.log('Authorization header:', event.headers.Authorization);
  console.log('Method ARN:', event.methodArn);
  
  // Your validation logic
  // ...
}`);
```

---

### Error: "Internal server error" (500)

**Problem:** Lambda function threw an unhandled exception.

**Solution:**
1. Check CloudWatch Logs for the Lambda function
2. Add try-catch blocks to handle errors
3. Return proper error responses

```typescript
export async function handler(event: any) {
  try {
    // Your code
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Internal server error',
        message: error.message
      })
    };
  }
}
```

## DynamoDB Issues

### Error: "The provided key element does not match the schema"

**Problem:** Query or GetItem using wrong key attributes.

**Solution:**
Ensure you're using the correct partition key (and sort key if defined):

```typescript
// Table definition
table.addKeys('userId', 'timestamp');

// Correct query
const params = {
  TableName: tableName,
  Key: {
    userId: 'user-123',
    timestamp: '2024-01-01'
  }
};

// Incorrect - missing sort key
const params = {
  TableName: tableName,
  Key: {
    userId: 'user-123'  // ❌ Missing timestamp
  }
};
```

---

### Error: "ValidationException: One or more parameter values were invalid"

**Problem:** Invalid DynamoDB operation parameters.

**Solution:**
Common causes:
1. Empty string values (not allowed in DynamoDB)
2. Missing required attributes
3. Invalid attribute types

```typescript
// Avoid empty strings
const item = {
  userId: 'user-123',
  name: name || 'Unknown',  // Don't use empty string
  email: email || null  // Use null instead of empty string
};

// Remove null/undefined values
const cleanItem = Object.fromEntries(
  Object.entries(item).filter(([_, v]) => v != null && v !== '')
);
```

---

### Error: "Requested resource not found"

**Problem:** Table doesn't exist or wrong table name.

**Solution:**
Use environment variables to pass table name:

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler', {
  env: {
    TABLE_NAME: table.table.tableName  // Use CDK reference
  }
});

// In Lambda
const tableName = process.env.TABLE_NAME;
```

---

### Error: "ConditionalCheckFailedException"

**Problem:** Conditional expression in Put/Update operation failed.

**Solution:**
This is often expected behavior (e.g., preventing duplicate items). Handle it gracefully:

```typescript
try {
  await dynamodb.put({
    TableName: tableName,
    Item: item,
    ConditionExpression: 'attribute_not_exists(userId)'
  }).promise();
} catch (error) {
  if (error.code === 'ConditionalCheckFailedException') {
    return {
      statusCode: 409,
      body: JSON.stringify({ error: 'Item already exists' })
    };
  }
  throw error;
}
```

## Authentication and Authorization

### Error: "User is not authorized to access this resource"

**Problem:** Lambda authorizer policy doesn't allow access.

**Solution:**
Ensure authorizer returns correct policy:

```typescript
api.authorizer('auth', `async (event) => {
  // Validate token
  const isValid = validateToken(event.headers.Authorization);
  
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
        Resource: event.methodArn  // Allow access to this endpoint
      }]
    }
  };
}`);
```

**Allow all endpoints:**
```typescript
Resource: event.methodArn.split('/').slice(0, -1).join('/') + '/*'
```

---

### Error: "Invalid authorization token"

**Problem:** Malformed or expired JWT token.

**Solution:**
1. Verify token format (should be `Bearer <token>`)
2. Check token expiration
3. Validate token signature

```typescript
const token = event.headers.Authorization?.replace('Bearer ', '');

if (!token) {
  throw new Error('Missing authorization token');
}

// Validate JWT
const decoded = jwt.verify(token, SECRET_KEY);
```

## Performance Issues

### Slow API Response Times

**Problem:** API requests taking too long.

**Solutions:**

1. **Check Lambda cold starts:**
```typescript
// Increase memory for faster cold starts
fn.code('./lambda/handler', {
  memorySize: 1024
});
```

2. **Use direct DynamoDB integration:**
```typescript
// Skip Lambda entirely
api.get('/items/{id}').dynamodb(table.table);
```

3. **Optimize Lambda code:**
```typescript
// Initialize SDK clients outside handler
const dynamodb = new AWS.DynamoDB.DocumentClient();

export async function handler(event: any) {
  // Use pre-initialized client
}
```

4. **Enable DAX caching:**
```typescript
table.createDax(subnetIds, securityGroupIds);
```

---

### High Lambda Costs

**Problem:** Lambda costs are higher than expected.

**Solutions:**

1. **Right-size memory:**
```typescript
// Start with lower memory and increase if needed
fn.code('./lambda/handler', {
  memorySize: 256  // Instead of 1024
});
```

2. **Reduce timeout:**
```typescript
fn.code('./lambda/handler', {
  timeout: Duration.seconds(10)  // Instead of 30
});
```

3. **Use direct integrations:**
```typescript
// Avoid Lambda for simple CRUD
api.get('/items').dynamodb(table.table);
```

## Debugging Tips

### Enable Detailed CloudWatch Logs

Add detailed logging to your Lambda functions:

```typescript
export async function handler(event: any) {
  console.log('Event:', JSON.stringify(event, null, 2));
  console.log('Environment:', process.env);
  
  try {
    const result = await processRequest(event);
    console.log('Result:', result);
    return result;
  } catch (error) {
    console.error('Error:', error);
    console.error('Stack:', error.stack);
    throw error;
  }
}
```

### View CloudWatch Logs

```bash
# Using AWS CLI
aws logs tail /aws/lambda/YourFunctionName --follow

# Or use CloudWatch Logs Insights in AWS Console
```

### Test Lambda Functions Locally

Use AWS SAM or Lambda test events:

```bash
# Install SAM CLI
brew install aws-sam-cli

# Test function locally
sam local invoke YourFunction -e event.json
```

### Use CDK Diff Before Deploying

Preview changes before deployment:

```bash
cdk diff
```

### Enable X-Ray Tracing

Add distributed tracing for debugging:

```typescript
const fn = new FunctionConstruct(this, 'MyFunction');
fn.code('./lambda/handler', {
  tracing: Lambda.Tracing.ACTIVE
});
```

### Check CloudFormation Events

View deployment progress and errors:

```bash
# AWS Console: CloudFormation > Stacks > YourStack > Events

# Or use AWS CLI
aws cloudformation describe-stack-events --stack-name YourStackName
```

### Validate IAM Permissions

Test if Lambda has required permissions:

```bash
# Check Lambda execution role
aws lambda get-function --function-name YourFunction

# View role policies
aws iam get-role-policy --role-name YourLambdaRole --policy-name YourPolicy
```

## Getting More Help

If you're still experiencing issues:

1. **Check AWS Service Health**: [AWS Service Health Dashboard](https://status.aws.amazon.com/)
2. **Review AWS CDK Documentation**: [AWS CDK Docs](https://docs.aws.amazon.com/cdk/)
3. **Search GitHub Issues**: [DevArchy CDK Issues](https://github.com/diegotorres0303/devarchy-cdk/issues)
4. **Ask for Help**: [Open a new issue](https://github.com/diegotorres0303/devarchy-cdk/issues/new)

## Common Error Codes Reference

| Error Code | Service | Common Cause | Solution |
|------------|---------|--------------|----------|
| 400 | API Gateway | Invalid request | Validate input data |
| 403 | API Gateway | Authorization failed | Check authorizer logic |
| 500 | Lambda | Unhandled exception | Add error handling |
| 502 | API Gateway | Lambda error | Check Lambda logs |
| 503 | API Gateway | Service unavailable | Check AWS service health |
| 504 | API Gateway | Timeout | Increase Lambda timeout |
| AccessDeniedException | DynamoDB | Missing permissions | Grant IAM permissions |
| ResourceNotFoundException | DynamoDB | Table not found | Verify table name |
| ValidationException | DynamoDB | Invalid parameters | Check request format |
| ConditionalCheckFailedException | DynamoDB | Condition not met | Handle gracefully |

## Additional Resources

- [Getting Started Guide](./guides/getting-started.md)
- [Best Practices](./guides/best-practices.md)
- [API Documentation](./api/)
- [AWS CDK Troubleshooting](https://docs.aws.amazon.com/cdk/latest/guide/troubleshooting.html)
- [AWS Lambda Troubleshooting](https://docs.aws.amazon.com/lambda/latest/dg/lambda-troubleshooting.html)
- [API Gateway Troubleshooting](https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-troubleshooting.html)
