import {
  aws_s3 as S3,
  aws_s3_notifications as S3Notifications,
  aws_lambda as Lambda,
  CfnOutput,
} from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { FunctionConstruct } from '../../compute';

/**
 * Supported S3 event types for notifications
 */
export enum EventType {
  OBJECT_CREATED = 's3:ObjectCreated:*',
  OBJECT_CREATED_PUT = 's3:ObjectCreated:Put',
  OBJECT_CREATED_POST = 's3:ObjectCreated:Post',
  OBJECT_CREATED_COPY = 's3:ObjectCreated:Copy',
  OBJECT_CREATED_COMPLETE_MULTIPART_UPLOAD = 's3:ObjectCreated:CompleteMultipartUpload',
  OBJECT_REMOVED = 's3:ObjectRemoved:*',
  OBJECT_REMOVED_DELETE = 's3:ObjectRemoved:Delete',
  OBJECT_REMOVED_DELETE_MARKER_CREATED = 's3:ObjectRemoved:DeleteMarkerCreated',
  OBJECT_RESTORE_POST = 's3:ObjectRestore:Post',
  OBJECT_RESTORE_COMPLETED = 's3:ObjectRestore:Completed',
  REPLICATION_OPERATION_FAILED_REPLICATION = 's3:Replication:OperationFailedReplication',
  REPLICATION_OPERATION_MISSED_THRESHOLD = 's3:Replication:OperationMissedThreshold',
  REPLICATION_OPERATION_REPLICATED_AFTER_THRESHOLD = 's3:Replication:OperationReplicatedAfterThreshold',
  REPLICATION_OPERATION_NOT_TRACKED = 's3:Replication:OperationNotTracked'
}

/**
 * Filter configuration for S3 event notifications
 */
interface NotificationFilter {
  prefix?: string;
  suffix?: string;
}

/**
 * Simplified S3 bucket wrapper with event notifications and filtering
 */
export class BucketConstruct extends Construct {
  public bucket?: S3.Bucket;
  private notificationCounter = 0;
  private currentFilter?: NotificationFilter;

  constructor(scope: Construct, id: string) {
    super(scope, id);
  }

  /**
   * Create the S3 bucket with specified configuration
   * @param bucketName - Optional bucket name (auto-generated if not provided)
   * @param options - Bucket configuration options
   * @returns this for method chaining
   */
  create(bucketName?: string, options?: {
    versioned?: boolean;
    publicRead?: boolean;
    websiteIndex?: string;
    websiteError?: string;
    cors?: boolean;
    lifecycleRules?: S3.LifecycleRule[];
  }): this {
    // Build bucket props object with all properties at once
    const bucketProps: S3.BucketProps = {
      bucketName,
      versioned: options?.versioned || false,
      publicReadAccess: options?.publicRead || false,
      blockPublicAccess: options?.publicRead 
        ? S3.BlockPublicAccess.BLOCK_ACLS 
        : S3.BlockPublicAccess.BLOCK_ALL,
      
      // Website configuration
      ...(options?.websiteIndex && {
        websiteIndexDocument: options.websiteIndex,
        websiteErrorDocument: options?.websiteError || 'error.html'
      }),

      // CORS configuration
      ...(options?.cors && {
        cors: [{
          allowedHeaders: ['*'],
          allowedMethods: [
            S3.HttpMethods.GET,
            S3.HttpMethods.POST,
            S3.HttpMethods.PUT,
            S3.HttpMethods.DELETE,
            S3.HttpMethods.HEAD
          ],
          allowedOrigins: ['*'],
          exposedHeaders: ['ETag'],
          maxAge: 3000
        }]
      }),

      // Lifecycle rules
      ...(options?.lifecycleRules && {
        lifecycleRules: options.lifecycleRules
      })
    };

    this.bucket = new S3.Bucket(this, 'Bucket', bucketProps);

    // Output bucket name and URL
    new CfnOutput(this, 'BucketName', {
      value: this.bucket.bucketName,
      description: 'S3 Bucket Name'
    });

    new CfnOutput(this, 'BucketUrl', {
      value: this.bucket.bucketWebsiteUrl || `https://${this.bucket.bucketName}.s3.amazonaws.com`,
      description: 'S3 Bucket URL'
    });

    return this;
  }

  /**
   * Set filter criteria for the next event notification
   * @param filter - Filter configuration for object key patterns
   * @returns this for method chaining
   * 
   * @example
   * // Filter by file extension
   * .filter({ suffix: '.json' })
   * 
   * // Filter by prefix (folder)
   * .filter({ prefix: 'uploads/' })
   * 
   * // Filter by both prefix and suffix
   * .filter({ prefix: 'images/', suffix: '.jpg' })
   */
  filter(filter: NotificationFilter): this {
    this.currentFilter = filter;
    return this;
  }

  /**
   * Add event notification for S3 bucket events
   * @param eventType - Type of S3 event to listen for
   * @param handlerFn - FunctionConstruct to handle the event
   * @returns this for method chaining
   * 
   * @example
   * // Basic object created notification
   * bucket.on(EventType.OBJECT_CREATED, processorFn);
   * 
   * // With filtering
   * bucket
   *   .filter({ suffix: '.json' })
   *   .on(EventType.OBJECT_CREATED, jsonProcessorFn);
   */
  on(eventType: EventType, handlerFn: FunctionConstruct): this {
    if (!this.bucket) {
      throw new Error('Cannot add event notification: Bucket has not been created yet');
    }

    if (!handlerFn.handlerFn) {
      throw new Error('Cannot add event notification: Handler function has not been created yet');
    }

    // Create notification filter if specified
    const filters: S3.NotificationKeyFilter[] = [];
    if (this.currentFilter) {
      const keyFilter: any = {};
      if (this.currentFilter.prefix) {
        keyFilter.prefix = this.currentFilter.prefix;
      }
      if (this.currentFilter.suffix) {
        keyFilter.suffix = this.currentFilter.suffix;
      }
      filters.push(keyFilter);
    }

    // Add Lambda notification
    this.bucket.addEventNotification(
      eventType as S3.EventType,
      new S3Notifications.LambdaDestination(handlerFn.handlerFn),
      ...filters
    );

    // Reset filter for next chain
    this.currentFilter = undefined;
    this.notificationCounter++;

    return this;
  }

  /**
   * Grant read permissions to a Lambda function
   * @param handlerFn - FunctionConstruct to grant permissions to
   * @returns this for method chaining
   */
  grantRead(handlerFn: FunctionConstruct): this {
    if (!this.bucket || !handlerFn.handlerFn) {
      throw new Error('Cannot grant permissions: Bucket or handler function not created');
    }

    this.bucket.grantRead(handlerFn.handlerFn);
    return this;
  }

  /**
   * Grant write permissions to a Lambda function
   * @param handlerFn - FunctionConstruct to grant permissions to
   * @returns this for method chaining
   */
  grantWrite(handlerFn: FunctionConstruct): this {
    if (!this.bucket || !handlerFn.handlerFn) {
      throw new Error('Cannot grant permissions: Bucket or handler function not created');
    }

    this.bucket.grantWrite(handlerFn.handlerFn);
    return this;
  }

  /**
   * Grant read/write permissions to a Lambda function
   * @param handlerFn - FunctionConstruct to grant permissions to
   * @returns this for method chaining
   */
  grantReadWrite(handlerFn: FunctionConstruct): this {
    if (!this.bucket || !handlerFn.handlerFn) {
      throw new Error('Cannot grant permissions: Bucket or handler function not created');
    }

    this.bucket.grantReadWrite(handlerFn.handlerFn);
    return this;
  }

  /**
   * Enable versioning on the bucket
   * @returns this for method chaining
   */
  enableVersioning(): this {
    if (!this.bucket) {
      throw new Error('Cannot enable versioning: Bucket has not been created yet');
    }

    // Note: Versioning must be set during bucket creation
    // This method is for documentation purposes
    console.warn('Versioning must be enabled during bucket creation using create() options');
    return this;
  }

  /**
   * Configure the bucket as a static website
   * @param indexDocument - Index document (default: index.html)
   * @param errorDocument - Error document (default: error.html)
   * @returns this for method chaining
   */
  enableWebsite(indexDocument = 'index.html', errorDocument = 'error.html'): this {
    if (!this.bucket) {
      throw new Error('Cannot enable website: Bucket has not been created yet');
    }

    // Note: Website configuration must be set during bucket creation
    // This method is for documentation purposes
    console.warn('Website configuration must be enabled during bucket creation using create() options');
    return this;
  }
}