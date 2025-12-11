# WebAppConstruct

Simplified CloudFront + S3 static website hosting wrapper that makes it easy to deploy web applications with CDN distribution, custom domains, and Lambda@Edge functions.

## Overview

`WebAppConstruct` provides a fluent API for deploying static websites and single-page applications with CloudFront CDN, S3 storage, Route 53 DNS, and Lambda@Edge for dynamic behavior at the edge.

## Constructor

```typescript
constructor(scope: Construct, id: string, props?: {
  domainName?: string,
  hostedZoneId?: string,
  certArn?: string
})
```

### Parameters

- `scope` - The parent construct
- `id` - Unique identifier for this construct
- `props` - Optional configuration:
  - `domainName?: string` - Custom domain name (e.g., 'app.example.com')
  - `hostedZoneId?: string` - Route 53 hosted zone ID (creates new zone if not provided)
  - `certArn?: string` - ACM certificate ARN for HTTPS

### Example

```typescript
import { WebAppConstruct } from 'devarchy-cdk';

// Basic deployment
const webapp = new WebAppConstruct(this, 'MyWebApp');

// With custom domain
const webapp = new WebAppConstruct(this, 'MyWebApp', {
  domainName: 'app.example.com',
  hostedZoneId: 'Z1234567890ABC',
  certArn: 'arn:aws:acm:us-east-1:123456789012:certificate/...'
});
```

## Methods

### addAssets()

Upload local files to S3 and serve them through CloudFront.

```typescript
addAssets(path: string, destinationPath?: string): WebAppConstruct
```

#### Parameters

- `path` - Local directory path containing files to upload
- `destinationPath` - Optional S3 key prefix for uploaded files

#### Returns

`WebAppConstruct` - Returns this for chaining

#### Behavior

- Uploads all files from the local path to S3
- Files are automatically distributed through CloudFront
- Supports multiple calls to upload different directories

#### Important: Size Limitations

`addAssets()` uses CDK deployment for uploading files, which has size limitations:
- **Optimal for**: Build outputs (dist/, build/ folders), typically under 50MB
- **Not suitable for**: Large assets (videos, large images, datasets)

For large assets, upload directly to the S3 bucket after deployment:

```typescript
// In your CDK stack
const webapp = new WebAppConstruct(this, 'MyWebApp');
webapp.addAssets('./dist');  // Upload build files via CDK

// Output the bucket name
new CfnOutput(this, 'BucketName', {
  value: webapp.webappBucket.bucketName
});

// After deployment, upload large files using AWS CLI:
// aws s3 cp ./large-video.mp4 s3://your-bucket-name/videos/
// aws s3 sync ./large-assets s3://your-bucket-name/assets/
```

Or use the AWS SDK:

```typescript
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { readFileSync } from 'fs';

const s3 = new S3Client({ region: 'us-east-1' });

await s3.send(new PutObjectCommand({
  Bucket: 'your-bucket-name',
  Key: 'videos/large-video.mp4',
  Body: readFileSync('./large-video.mp4')
}));
```

#### Examples

**Basic Upload:**

```typescript
const webapp = new WebAppConstruct(this, 'MyWebApp');
webapp.addAssets('./dist');
```

**With Destination Path:**

```typescript
webapp.addAssets('./build', 'v1');
// Files accessible at: https://domain.com/v1/index.html
```

**Multiple Uploads:**

```typescript
webapp
  .addAssets('./dist')
  .addAssets('./assets', 'static');
```

### run()

Execute local commands before deployment (e.g., build scripts).

```typescript
run(path: string, commands: string | string[]): WebAppConstruct
```

#### Parameters

- `path` - Working directory for command execution
- `commands` - Single command or array of commands to execute

#### Returns

`WebAppConstruct` - Returns this for chaining

#### Examples

**Single Command:**

```typescript
const webapp = new WebAppConstruct(this, 'MyWebApp');
webapp
  .run('./frontend', 'npm run build')
  .addAssets('./frontend/dist');
```

**Multiple Commands:**

```typescript
webapp.run('./frontend', [
  'npm install',
  'npm run test',
  'npm run build'
]);
```

**React App:**

```typescript
webapp
  .run('./react-app', 'npm run build')
  .addAssets('./react-app/build');
```

**Vue App:**

```typescript
webapp
  .run('./vue-app', 'npm run build')
  .addAssets('./vue-app/dist');
```

### path()

Set the path pattern for subsequent Lambda@Edge functions.

```typescript
path(pathPattern: string): WebAppConstruct
```

#### Parameters

- `pathPattern` - CloudFront path pattern (e.g., '/api/*', '/auth/*')

#### Returns

`WebAppConstruct` - Returns this for chaining

#### Example

```typescript
webapp
  .path('/api/*')
  .onViewerRequest('./lambda/auth-check');
```

### on()

Add Lambda@Edge function for a specific CloudFront event type.

```typescript
on(eventType: CloudFront.LambdaEdgeEventType, handlerCode: string | string[]): WebAppConstruct
```

#### Parameters

- `eventType` - CloudFront event type:
  - `WebAppConstruct.EVENT_TYPES.VIEWER_REQUEST`
  - `WebAppConstruct.EVENT_TYPES.VIEWER_RESPONSE`
  - `WebAppConstruct.EVENT_TYPES.ORIGIN_REQUEST`
  - `WebAppConstruct.EVENT_TYPES.ORIGIN_RESPONSE`
- `handlerCode` - Lambda function code (string or array of strings)

#### Returns

`WebAppConstruct` - Returns this for chaining

#### Example

```typescript
const { VIEWER_REQUEST } = WebAppConstruct.EVENT_TYPES;

webapp
  .path('/admin/*')
  .on(VIEWER_REQUEST, './lambda/admin-auth');
```

### onViewerRequest()

Add Lambda@Edge function that runs when CloudFront receives a request from a viewer.

```typescript
onViewerRequest(handlerCode: string): WebAppConstruct
```

#### Parameters

- `handlerCode` - Lambda function code as string, local path, or S3 URL

#### Returns

`WebAppConstruct` - Returns this for chaining

#### Important: us-east-1 Requirement

**Lambda@Edge functions must be deployed in the us-east-1 region.** This is an AWS requirement because CloudFront's global infrastructure is managed from us-east-1.

If your stack is in a different region (e.g., us-east-2), you have two options:
1. **Deploy your entire stack in us-east-1**: `cdk deploy --region us-east-1`
2. **Skip Lambda@Edge functions** until you can deploy in us-east-1

#### Note

Currently, this method only accepts handler code as a string and creates a Lambda function internally with a 3-second timeout. Lambda@Edge functions are regular `Lambda.Function` instances with special constraints (must be in us-east-1, size limits, timeout limits).

For more control over Lambda configuration, future versions could support passing a `FunctionConstruct` instance directly.

#### Use Cases

- Authentication and authorization
- Request header manipulation
- URL rewriting
- A/B testing
- Bot detection

#### Examples

**Authentication:**

```typescript
webapp
  .path('/protected/*')
  .onViewerRequest(`async (event) => {
    const request = event.Records[0].cf.request;
    const headers = request.headers;
    
    // Check for auth token
    const authHeader = headers.authorization?.[0]?.value;
    
    if (!authHeader || !isValidToken(authHeader)) {
      return {
        status: '401',
        statusDescription: 'Unauthorized',
        body: 'Access denied'
      };
    }
    
    return request;
  }`);
```

**URL Rewriting:**

```typescript
webapp
  .path('/*')
  .onViewerRequest(`async (event) => {
    const request = event.Records[0].cf.request;
    
    // Redirect /old-page to /new-page
    if (request.uri === '/old-page') {
      request.uri = '/new-page';
    }
    
    // Default to index.html for SPA
    if (!request.uri.includes('.')) {
      request.uri = '/index.html';
    }
    
    return request;
  }`);
```

**Mock API Response (No S3 Assets Needed):**

```typescript
webapp
  .path('/api/*')
  .onViewerRequest(`async (event) => {
    const request = event.Records[0].cf.request;
    
    // Return mock JSON response directly from Lambda@Edge
    return {
      status: '200',
      statusDescription: 'OK',
      headers: {
        'content-type': [{
          key: 'Content-Type',
          value: 'application/json'
        }],
        'access-control-allow-origin': [{
          key: 'Access-Control-Allow-Origin',
          value: '*'
        }]
      },
      body: JSON.stringify({
        success: true,
        message: 'Hello from Lambda@Edge!',
        path: request.uri,
        method: request.method,
        timestamp: new Date().toISOString()
      })
    };
  }`);
```

**Mock HTML Page:**

```typescript
webapp
  .path('/test/*')
  .onViewerRequest(\`async (event) => {
    const request = event.Records[0].cf.request;
    
    return {
      status: '200',
      statusDescription: 'OK',
      headers: {
        'content-type': [{
          key: 'Content-Type',
          value: 'text/html'
        }]
      },
      body: \\\`
        <!DOCTYPE html>
        <html>
        <head><title>Lambda@Edge Test</title></head>
        <body>
          <h1>Hello from Lambda@Edge!</h1>
          <p>URI: \\\${request.uri}</p>
          <p>Method: \\\${request.method}</p>
          <p>Timestamp: \\\${new Date().toISOString()}</p>
        </body>
        </html>
      \\\`
    };
  }\`);
```

### onViewerResponse()

Add Lambda@Edge function that runs before CloudFront returns a response to the viewer.

```typescript
onViewerResponse(handlerCode: string): WebAppConstruct
```

#### Parameters

- `handlerCode` - Lambda function code as string, local path, or S3 URL

#### Returns

`WebAppConstruct` - Returns this for chaining

#### Note

Currently creates a Lambda function internally with a 3-second timeout. Lambda@Edge functions are regular `Lambda.Function` instances that CloudFront executes at edge locations.

#### Use Cases

- Adding security headers
- Response header manipulation
- Cookie management
- Content modification

#### Examples

**Security Headers:**

```typescript
webapp
  .path('/*')
  .onViewerResponse(`async (event) => {
    const response = event.Records[0].cf.response;
    const headers = response.headers;
    
    // Add security headers
    headers['strict-transport-security'] = [{
      key: 'Strict-Transport-Security',
      value: 'max-age=31536000; includeSubDomains'
    }];
    headers['x-content-type-options'] = [{
      key: 'X-Content-Type-Options',
      value: 'nosniff'
    }];
    headers['x-frame-options'] = [{
      key: 'X-Frame-Options',
      value: 'DENY'
    }];
    
    return response;
  }`);
```

### onOriginRequest()

Add Lambda@Edge function that runs before CloudFront forwards a request to the origin.

```typescript
onOriginRequest(handlerCode: string): WebAppConstruct
```

#### Parameters

- `handlerCode` - Lambda function code as string, local path, or S3 URL

#### Returns

`WebAppConstruct` - Returns this for chaining

#### Note

Creates a Lambda function internally with a 3-second timeout. Origin request functions can have up to 30-second timeout and 50MB size limit.

#### Use Cases

- Origin selection
- Request header modification
- Cache key normalization
- Dynamic origin routing

#### Example

```typescript
webapp
  .path('/api/*')
  .onOriginRequest(`async (event) => {
    const request = event.Records[0].cf.request;
    
    // Add custom header for origin
    request.headers['x-custom-header'] = [{
      key: 'X-Custom-Header',
      value: 'custom-value'
    }];
    
    return request;
  }`);
```

### onOriginResponse()

Add Lambda@Edge function that runs after CloudFront receives a response from the origin.

```typescript
onOriginResponse(handlerCode: string): WebAppConstruct
```

#### Parameters

- `handlerCode` - Lambda function code as string, local path, or S3 URL

#### Returns

`WebAppConstruct` - Returns this for chaining

#### Note

Creates a Lambda function internally with a 3-second timeout. Origin response functions can have up to 30-second timeout and 50MB size limit.

#### Use Cases

- Response caching control
- Error page generation
- Response header modification
- Content transformation

#### Example

```typescript
webapp
  .path('/*')
  .onOriginResponse(`async (event) => {
    const response = event.Records[0].cf.response;
    
    // Generate custom error page for 404
    if (response.status === '404') {
      response.status = '200';
      response.body = '<html><body><h1>Page Not Found</h1></body></html>';
      response.headers['content-type'] = [{
        key: 'Content-Type',
        value: 'text/html'
      }];
    }
    
    return response;
  }`);
```

## Properties

### webappBucket

```typescript
webappBucket: S3.Bucket
```

The S3 bucket storing the website files.

### cdnDistribution

```typescript
cdnDistribution: CloudFront.Distribution
```

The CloudFront distribution serving the website.

## Complete Example

```typescript
import { Stack } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { WebAppConstruct } from 'devarchy-cdk';

export class MyStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);

    const webapp = new WebAppConstruct(this, 'MyWebApp', {
      domainName: 'app.example.com',
      hostedZoneId: 'Z1234567890ABC',
      certArn: 'arn:aws:acm:us-east-1:123456789012:certificate/...'
    });

    // Build and deploy React app
    webapp
      .run('./frontend', [
        'npm install',
        'npm run build'
      ])
      .addAssets('./frontend/build');

    // Add security headers
    webapp
      .path('/*')
      .onViewerResponse(`async (event) => {
        const response = event.Records[0].cf.response;
        response.headers['strict-transport-security'] = [{
          key: 'Strict-Transport-Security',
          value: 'max-age=31536000'
        }];
        return response;
      }`);

    // Protect admin routes
    webapp
      .path('/admin/*')
      .onViewerRequest('./lambda/admin-auth');

    // Handle SPA routing
    webapp
      .path('/*')
      .onViewerRequest(`async (event) => {
        const request = event.Records[0].cf.request;
        if (!request.uri.includes('.')) {
          request.uri = '/index.html';
        }
        return request;
      }`);
  }
}
```

## Lambda@Edge Event Structure

Lambda@Edge functions receive events with this structure:

```typescript
{
  Records: [{
    cf: {
      config: {
        distributionDomainName: string,
        distributionId: string,
        eventType: 'viewer-request' | 'viewer-response' | 'origin-request' | 'origin-response',
        requestId: string
      },
      request?: {
        clientIp: string,
        headers: { [key: string]: Array<{ key: string, value: string }> },
        method: string,
        querystring: string,
        uri: string,
        body?: {
          action: 'read-only' | 'replace',
          data: string,
          encoding: 'base64' | 'text',
          inputTruncated: boolean
        }
      },
      response?: {
        status: string,
        statusDescription: string,
        headers: { [key: string]: Array<{ key: string, value: string }> },
        body?: string
      }
    }
  }]
}
```

## Lambda@Edge Logging and Debugging

### Finding Lambda@Edge Logs

Lambda@Edge logs appear in **CloudWatch Logs in the region where the edge location executed the function**, not necessarily where you deployed it.

#### Common Log Locations:
- **us-east-1** (N. Virginia) - Most US traffic
- **us-west-2** (Oregon) - West Coast US traffic
- **eu-west-1** (Ireland) - European traffic
- **ap-southeast-1** (Singapore) - Asian traffic

#### Log Group Naming Pattern:
```
/aws/lambda/us-east-1.YourStack-WebApp-path-EventType-XXXXX
/aws/lambda/us-west-2.YourStack-WebApp-path-EventType-XXXXX
```

#### Finding Logs Across Regions:

**Method 1: CloudWatch Insights (Recommended)**
1. Go to CloudWatch → Logs → Insights
2. Select multiple regions in the dropdown
3. Search for your function logs:
```sql
fields @timestamp, @message
| filter @message like /Lambda@Edge/
| sort @timestamp desc
| limit 100
```

**Method 2: Check Multiple Regions**
Check CloudWatch Logs in these regions based on your location:
- US users: us-east-1, us-west-2
- European users: eu-west-1, eu-central-1
- Asian users: ap-southeast-1, ap-northeast-1

**Method 3: AWS CLI**
```bash
# Search for Lambda@Edge log groups across regions
aws logs describe-log-groups --query 'logGroups[?contains(logGroupName, `YourStack-WebApp`)]' --region us-east-1
aws logs describe-log-groups --query 'logGroups[?contains(logGroupName, `YourStack-WebApp`)]' --region us-west-2
```

### Testing Lambda@Edge Functions

#### Mock Responses for Testing
You can return complete responses from Lambda@Edge without needing S3 assets:

```typescript
// Test URL: https://your-domain.com/api/test
webapp
  .path('/api/*')
  .onViewerRequest(`async (event) => {
    console.log('Lambda@Edge triggered!', JSON.stringify(event, null, 2));
    
    return {
      status: '200',
      statusDescription: 'OK',
      headers: {
        'content-type': [{ key: 'Content-Type', value: 'application/json' }]
      },
      body: JSON.stringify({ message: 'Hello from Lambda@Edge!' })
    };
  }`);
```

#### Debugging Tips
1. **Add extensive logging** - Use `console.log()` liberally
2. **Wait 2-5 minutes** - Logs can take time to appear
3. **Test from different locations** - Logs may appear in different regions
4. **Use simple test cases first** - Start with basic request/response logging
5. **Check function creation** - Verify functions appear in us-east-1 Lambda console

## Best Practices

1. **Use Lambda@Edge sparingly** - Each invocation adds latency; use only when necessary
2. **Keep functions small** - Lambda@Edge has size limits (1MB for viewer functions, 50MB for origin functions)
3. **Set short timeouts** - Viewer functions: 5 seconds max, Origin functions: 30 seconds max
4. **Cache effectively** - Use CloudFront caching to reduce Lambda@Edge invocations
5. **Test locally first** - Lambda@Edge debugging is difficult; test logic locally
6. **Monitor costs** - Lambda@Edge runs in all edge locations; costs can add up
7. **Use viewer functions for auth** - Faster than origin functions for authentication
8. **Handle SPA routing** - Rewrite requests to index.html for single-page apps
9. **Add security headers** - Use onViewerResponse to add security headers
10. **Build before deploy** - Always run build commands before adding assets
11. **Use addAssets() for build outputs only** - CDK deployment has size limits; upload large assets separately using AWS CLI or SDK
12. **Invalidate CloudFront cache** - After uploading new files, create a CloudFront invalidation to clear the cache

## Limitations

- Lambda@Edge functions must be in us-east-1 region
- Viewer request/response functions: 1MB size limit, 5-second timeout
- Origin request/response functions: 50MB size limit, 30-second timeout
- Environment variables are not supported in Lambda@Edge
- Only Node.js and Python runtimes are supported
- Request body is read-only in viewer request functions
- `addAssets()` has size limitations due to CDK deployment constraints (typically ~50MB)
- Large assets (videos, large images) should be uploaded directly to S3 after deployment
