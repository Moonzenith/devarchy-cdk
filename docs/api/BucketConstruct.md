# BucketConstruct

Simplified S3 bucket wrapper that makes it easy to create S3 buckets with event notifications, filtering, and Lambda integrations.

## Overview

`BucketConstruct` provides a fluent API for creating S3 buckets with support for event notifications, object filtering, website hosting, CORS configuration, and seamless Lambda function integration.

## Constructor

```typescript
constructor(scope: Construct, id: string)
```

### Parameters

- `scope` - The parent construct
- `id` - Unique identifier for this construct

### Example

```typescript
import { BucketConstruct } from 'devarchy-cdk';

const bucket = new BucketConstruct(this, 'MyBucket');
```

## Methods

### create()

Create the S3 bucket with specified configuration.

```typescript
create(bucketName?: string, options?: {
  versioned?: boolean;
  publicRead?: boolean;
  websiteIndex?: string;
  websiteError?: string;
  cors?: boolean;
  lifecycleRules?: S3.LifecycleRule[];
}): BucketConstruct
```

#### Parameters

- `bucketName` - Optional bucket name (auto-generated if not provided)
- `options` - Optional bucket configuration:
  - `versioned` - Enable versioning (default: false)
  - `publicRead` - Allow public read access (default: false)
  - `websiteIndex` - Index document for static website hosting
  - `websiteError` - Error document for static website hosting
  - `cors` - Enable CORS with permissive defaults (default: false)
  - `lifecycleRules` - Array of lifecycle rules

#### Returns

`BucketConstruct` - Returns this for chaining

#### Examples

**Basic Bucket:**

```typescript
const bucket = new BucketConstruct(this, 'DataBucket');
bucket.create('my-data-bucket');
```

**Static Website Bucket:**

```typescript
const websiteBucket = new BucketConstruct(this, 'WebsiteBucket');
websiteBucket.create('my-website-bucket', {
  publicRead: true,
  websiteIndex: 'index.html',
  websiteError: 'error.html',
  cors: true
});
```

**Versioned Bucket with Lifecycle:**

```typescript
import { Duration } from 'aws-cdk-lib';
import * as S3 from 'aws-cdk-lib/aws-s3';

const archiveBucket = new BucketConstruct(this, 'ArchiveBucket');
archiveBucket.create('my-archive-bucket', {
  versioned: true,
  lifecycleRules: [{
    id: 'archive-old-versions',
    enabled: true,
    noncurrentVersionTransitions: [{
      storageClass: S3.StorageClass.GLACIER,
      transitionAfter: Duration.days(30)
    }],
    noncurrentVersionExpiration: Duration.days(365)
  }]
});
```

### filter()

Set filter criteria for the next event notification.

```typescript
filter(filter: {
  prefix?: string;
  suffix?: string;
}): BucketConstruct
```

#### Parameters

- `filter` - Filter configuration:
  - `prefix` - Object key prefix to match (e.g., 'uploads/')
  - `suffix` - Object key suffix to match (e.g., '.json')

#### Returns

`BucketConstruct` - Returns this for chaining

#### Examples

**Filter by File Extension:**

```typescript
bucket.filter({ suffix: '.json' })
```

**Filter by Folder:**

```typescript
bucket.filter({ prefix: 'uploads/' })
```

**Filter by Both:**

```typescript
bucket.filter({ prefix: 'images/', suffix: '.jpg' })
```

### on()

Add event notification for S3 bucket events.

```typescript
on(eventType: EventType, handlerFn: FunctionConstruct): BucketConstruct
```

#### Parameters

- `eventType` - Type of S3 event to listen for (see EventType enum)
- `handlerFn` - FunctionConstruct to handle the event

#### Returns

`BucketConstruct` - Returns this for chaining

#### Event Types

```typescript
enum EventType {
  OBJECT_CREATED = 's3:ObjectCreated:*',
  OBJECT_CREATED_PUT = 's3:ObjectCreated:Put',
  OBJECT_CREATED_POST = 's3:ObjectCreated:Post',
  OBJECT_CREATED_COPY = 's3:ObjectCreated:Copy',
  OBJECT_CREATED_COMPLETE_MULTIPART_UPLOAD = 's3:ObjectCreated:CompleteMultipartUpload',
  OBJECT_REMOVED = 's3:ObjectRemoved:*',
  OBJECT_REMOVED_DELETE = 's3:ObjectRemoved:Delete',
  OBJECT_REMOVED_DELETE_MARKER_CREATED = 's3:ObjectRemoved:DeleteMarkerCreated',
  OBJECT_RESTORE_POST = 's3:ObjectRestore:Post',
  OBJECT_RESTORE_COMPLETED = 's3:ObjectRestore:Completed'
}
```

#### Examples

**Basic Event Notification:**

```typescript
const processorFn = new FunctionConstruct(this, 'Processor');
processorFn.code('./lambda/process-upload');

bucket.on(EventType.OBJECT_CREATED, processorFn);
```

**With Filtering:**

```typescript
const jsonProcessorFn = new FunctionConstruct(this, 'JsonProcessor');
jsonProcessorFn.code('./lambda/process-json');

bucket
  .filter({ suffix: '.json' })
  .on(EventType.OBJECT_CREATED, jsonProcessorFn);
```

**Multiple Event Handlers:**

```typescript
const imageProcessorFn = new FunctionConstruct(this, 'ImageProcessor');
imageProcessorFn.code('./lambda/process-image');

const documentProcessorFn = new FunctionConstruct(this, 'DocumentProcessor');
documentProcessorFn.code('./lambda/process-document');

// Process images
bucket
  .filter({ prefix: 'images/', suffix: '.jpg' })
  .on(EventType.OBJECT_CREATED, imageProcessorFn);

// Process documents
bucket
  .filter({ prefix: 'documents/', suffix: '.pdf' })
  .on(EventType.OBJECT_CREATED, documentProcessorFn);

// Handle deletions
bucket.on(EventType.OBJECT_REMOVED, cleanupFn);
```

### Permission Methods

Grant S3 permissions to Lambda functions.

```typescript
grantRead(handlerFn: FunctionConstruct): BucketConstruct
grantWrite(handlerFn: FunctionConstruct): BucketConstruct
grantReadWrite(handlerFn: FunctionConstruct): BucketConstruct
```

#### Examples

```typescript
const readerFn = new FunctionConstruct(this, 'Reader');
readerFn.code('./lambda/read-objects');

const writerFn = new FunctionConstruct(this, 'Writer');
writerFn.code('./lambda/write-objects');

bucket
  .grantRead(readerFn)
  .grantWrite(writerFn);
```

## Properties

### bucket

```typescript
bucket?: S3.Bucket
```

The underlying S3 bucket. Available after calling `create()`.

## Complete Examples

### Image Processing Pipeline

```typescript
import { Stack, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { BucketConstruct, EventType, FunctionConstruct } from 'devarchy-cdk';
import { Queue } from 'aws-cdk-lib/aws-sqs';

export class ImageProcessingStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);

    // Create buckets
    const uploadBucket = new BucketConstruct(this, 'UploadBucket');
    uploadBucket.create('image-uploads', {
      cors: true
    });

    const processedBucket = new BucketConstruct(this, 'ProcessedBucket');
    processedBucket.create('processed-images');

    // Create processing functions
    const resizeImageFn = new FunctionConstruct(this, 'ResizeImage');
    resizeImageFn.code('./lambda/resize-image', {
      timeout: Duration.seconds(60),
      memorySize: 1024,
      env: {
        PROCESSED_BUCKET: processedBucket.bucket!.bucketName
      }
    });

    const generateThumbnailFn = new FunctionConstruct(this, 'GenerateThumbnail');
    generateThumbnailFn.code('./lambda/generate-thumbnail', {
      timeout: Duration.seconds(30),
      memorySize: 512,
      env: {
        PROCESSED_BUCKET: processedBucket.bucket!.bucketName
      }
    });

    // Grant permissions
    uploadBucket.grantRead(resizeImageFn);
    uploadBucket.grantRead(generateThumbnailFn);
    processedBucket.grantWrite(resizeImageFn);
    processedBucket.grantWrite(generateThumbnailFn);

    // Set up event notifications
    uploadBucket
      .filter({ prefix: 'images/', suffix: '.jpg' })
      .on(EventType.OBJECT_CREATED, resizeImageFn);

    uploadBucket
      .filter({ prefix: 'images/', suffix: '.png' })
      .on(EventType.OBJECT_CREATED, resizeImageFn);

    // Generate thumbnails for all processed images
    processedBucket
      .filter({ prefix: 'resized/' })
      .on(EventType.OBJECT_CREATED, generateThumbnailFn);
  }
}
```

### Document Processing with Error Handling

```typescript
export class DocumentProcessingStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);

    // Create buckets and queues
    const documentBucket = new BucketConstruct(this, 'DocumentBucket');
    documentBucket.create('document-uploads');

    const errorQueue = new Queue(this, 'ErrorQueue');
    const successQueue = new Queue(this, 'SuccessQueue');

    // Create processing functions with destinations
    const extractTextFn = new FunctionConstruct(this, 'ExtractText');
    extractTextFn
      .then(successQueue)
      .catch(errorQueue)
      .code('./lambda/extract-text', {
        timeout: Duration.minutes(5),
        memorySize: 2048
      });

    const classifyDocumentFn = new FunctionConstruct(this, 'ClassifyDocument');
    classifyDocumentFn
      .then(successQueue)
      .catch(errorQueue)
      .code('./lambda/classify-document');

    // Grant permissions
    documentBucket.grantRead(extractTextFn);
    documentBucket.grantRead(classifyDocumentFn);

    // Set up event notifications with filtering
    documentBucket
      .filter({ suffix: '.pdf' })
      .on(EventType.OBJECT_CREATED, extractTextFn);

    documentBucket
      .filter({ suffix: '.docx' })
      .on(EventType.OBJECT_CREATED, extractTextFn);

    // Classify all uploaded documents
    documentBucket
      .filter({ prefix: 'uploads/' })
      .on(EventType.OBJECT_CREATED, classifyDocumentFn);

    // Handle document deletions
    const cleanupFn = new FunctionConstruct(this, 'Cleanup');
    cleanupFn.code('./lambda/cleanup-metadata');
    
    documentBucket.on(EventType.OBJECT_REMOVED, cleanupFn);
  }
}
```

### Static Website with API Integration

```typescript
export class WebsiteStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);

    // Create website bucket
    const websiteBucket = new BucketConstruct(this, 'WebsiteBucket');
    websiteBucket.create('my-website', {
      publicRead: true,
      websiteIndex: 'index.html',
      websiteError: 'error.html',
      cors: true
    });

    // Create assets bucket for user uploads
    const assetsBucket = new BucketConstruct(this, 'AssetsBucket');
    assetsBucket.create('website-assets', {
      cors: true
    });

    // Create processing function
    const optimizeAssetFn = new FunctionConstruct(this, 'OptimizeAsset');
    optimizeAssetFn.code('./lambda/optimize-asset', {
      env: {
        WEBSITE_BUCKET: websiteBucket.bucket!.bucketName
      }
    });

    // Grant permissions
    assetsBucket.grantRead(optimizeAssetFn);
    websiteBucket.grantWrite(optimizeAssetFn);

    // Process uploaded assets
    assetsBucket
      .filter({ prefix: 'uploads/' })
      .on(EventType.OBJECT_CREATED, optimizeAssetFn);
  }
}
```

## S3 Event Structure

When your Lambda function receives an S3 event, it has this structure:

```typescript
{
  Records: [
    {
      eventVersion: '2.1',
      eventSource: 'aws:s3',
      awsRegion: 'us-east-1',
      eventTime: '2023-01-01T12:00:00.000Z',
      eventName: 's3:ObjectCreated:Put',
      userIdentity: {
        principalId: 'AIDACKCEVSQ6C2EXAMPLE'
      },
      requestParameters: {
        sourceIPAddress: '192.0.2.76'
      },
      responseElements: {
        'x-amz-request-id': 'C3D13FE58DE4C810',
        'x-amz-id-2': 'FMyUVURIY8/IgAtTv8xRjskZQpcIZ9KG4V5Wp6S7S/JRWeUWerMUE5JgHvANOjpD'
      },
      s3: {
        s3SchemaVersion: '1.0',
        configurationId: 'testConfigRule',
        bucket: {
          name: 'my-bucket',
          ownerIdentity: {
            principalId: 'AIDACKCEVSQ6C2EXAMPLE'
          },
          arn: 'arn:aws:s3:::my-bucket'
        },
        object: {
          key: 'uploads/image.jpg',
          size: 1024,
          eTag: '0123456789abcdef0123456789abcdef',
          sequencer: '0A1B2C3D4E5F678901'
        }
      }
    }
  ]
}
```

## Best Practices

1. **Use specific event types** - Use specific event types like `OBJECT_CREATED_PUT` instead of `OBJECT_CREATED` when possible
2. **Filter events** - Use prefix and suffix filters to reduce unnecessary Lambda invocations
3. **Handle errors gracefully** - Use FunctionConstruct destinations for error handling
4. **Grant minimal permissions** - Only grant the S3 permissions your functions actually need
5. **Consider costs** - S3 event notifications and Lambda invocations have costs; filter appropriately
6. **Use versioning carefully** - Versioning can increase storage costs but provides data protection
7. **Monitor performance** - Large objects or high-frequency events may require memory/timeout adjustments

## Limitations

- Event filters are applied at the S3 level, not within Lambda
- Maximum of 1000 event notification configurations per bucket
- Some event types may not be available in all regions
- Website hosting and CORS must be configured during bucket creation
- Bucket names must be globally unique across all AWS accounts

## Integration with Other Constructs

### With RestApiConstruct

```typescript
// Create API endpoint to generate signed URLs
const api = new RestApiConstruct(this, 'UploadApi');
const generateUrlFn = new FunctionConstruct(this, 'GenerateUrl');

generateUrlFn.code('./lambda/generate-upload-url', {
  env: { BUCKET_NAME: uploadBucket.bucket!.bucketName }
});

uploadBucket.grantWrite(generateUrlFn);
api.post('/upload-url').fn(generateUrlFn);
```

### With DynamoConstruct

```typescript
// Store file metadata in DynamoDB
const metadataTable = new DynamoConstruct(this, 'FileMetadata');
metadataTable.addKeys('fileId');

const storeMetadataFn = new FunctionConstruct(this, 'StoreMetadata');
storeMetadataFn.code('./lambda/store-metadata', {
  env: { TABLE_NAME: metadataTable.table!.tableName }
});

metadataTable.table!.grantWriteData(storeMetadataFn.handlerFn!);
bucket.on(EventType.OBJECT_CREATED, storeMetadataFn);
```