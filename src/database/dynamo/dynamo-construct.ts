import {
  aws_iam as iam,
  aws_dynamodb as Dynamo,
  aws_dax as Dax,
  aws_lambda as Lambda,
  // aws_lambda_event_sources as LambdaEventSources,
  CfnOutput,
  PhysicalName,
  //
} from 'aws-cdk-lib';
import { Construct } from 'constructs';

import { FunctionConstruct } from '../../compute';


const unimplementedError = 'this method hasn`t been implemented, feel free to contribute';


export class DynamoCostruct extends Construct {
  private eventSourceCounter = 0;

  // static operations = {
  //     INSERT: 'Insert',
  //     MODIFY: 'Modify',
  //     DELETE: 'Delete',
  // };

  public table?: Dynamo.Table;
  public daxCache?: Dax.CfnCluster;

  private params: Dynamo.TableProps;

  constructor(scope: Construct, id: string) {
    super(scope, id);
    this.params = {
      tableName: PhysicalName.GENERATE_IF_NEEDED,
      partitionKey: {},
    } as Dynamo.TableProps;
  }

  addKeys(partitionKey: string, sortKey?: string) {
    const { STRING } = Dynamo.AttributeType;

    this.params = {
      tableName: PhysicalName.GENERATE_IF_NEEDED,
      billingMode: Dynamo.BillingMode.PAY_PER_REQUEST,
      partitionKey: {
        name: partitionKey,
        type: STRING,
      },
      sortKey: sortKey ? ({ name: sortKey, type: STRING }) : undefined,
      stream: Dynamo.StreamViewType.NEW_AND_OLD_IMAGES, // [ ] enable the hability to change this
    } as Dynamo.TableProps;

    this.table = new Dynamo.Table(this, 'testTable', this.params);

    new CfnOutput(this, 'tableName', {
      value: this.table.tableName,
      // exportName: 'tableName'
    });
  }

  end() {
    // this.params = {...this.params, billingMode}

    this.table = new Dynamo.Table(this, 'testTable', this.params);
  }

  addIndex() {
    throw new Error(unimplementedError);
  }

  addDax() {
    throw new Error(unimplementedError);
  }

  createDax(subnetIds: string[], securityGroupIds: string[]) {
    if (!this.table) return console.warn('can`t create a dax index without creating a table first');

    // [ ] Dax?
    const daxRole = new iam.Role(this, 'DaxRole', {
      assumedBy: new iam.ServicePrincipal('dax.amazonaws.com'),
      description: 'service role for DAX',
    });

    daxRole.addToPolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['dynamodb:*'],
      resources: [this.table.tableArn],
    }));

    const daxSubnetGroup = new Dax.CfnSubnetGroup(this, 'DaxSubnetGroup', {
      description: 'private subnet group for DAX',
      subnetIds: subnetIds, // [] create a subnet and get the id
      subnetGroupName: 'dax-test-group-2',
    });

    this.daxCache = new Dax.CfnCluster(this, 'DaxCluster', {
      iamRoleArn: daxRole.roleArn,
      nodeType: 'dax.t3.small',
      replicationFactor: 1,
      securityGroupIds: securityGroupIds,
      subnetGroupName: daxSubnetGroup.ref,
    });


    new CfnOutput(this, 'daxEndpoint', {
      value: this.daxCache.attrClusterDiscoveryEndpointUrl,
      // exportName: 'daxClusterEndpointUrl'
    });

  }

  // Enhanced on() method with filter and options support
  private currentFilter?: any;
  private currentOptions?: {
    batchSize?: number;
    startingPosition?: 'LATEST' | 'TRIM_HORIZON';
  };

  /**
   * Create a Lambda function that triggers on DynamoDB stream events
   * @param eventName - Name for the event handler
   * @param handlerFn - FunctionConstruct instance to use as handler
   * @returns this for method chaining
   */
  on(eventName: string, handlerFn: FunctionConstruct): this {
    
    if (!this.table) {
      throw new Error('Cannot add event handler: Table has not been created yet');
    }

    // Ensure the table has streams enabled
    if (!this.table.tableStreamArn) {
      throw new Error('Cannot add event handler: Table streams are not enabled');
    }

    // Grant the Lambda function permission to read from the stream
    this.table.grantStreamRead(handlerFn.handlerFn!);

    // Create unique construct ID to avoid collisions
    const eventSourceCounterFiltered = this.currentFilter 
      ? `${eventName}EventSource${this.eventSourceCounter}Filtered`
      : `${eventName}EventSource${this.eventSourceCounter}`;
    
    this.eventSourceCounter++;

    // Create event source mapping
    const eventSourceMapping = new Lambda.EventSourceMapping(this, eventSourceCounterFiltered, {
      eventSourceArn: this.table.tableStreamArn,
      target: handlerFn.handlerFn!,
      batchSize: this.currentOptions?.batchSize || 1,
      startingPosition: this.currentOptions?.startingPosition === 'TRIM_HORIZON' 
        ? Lambda.StartingPosition.TRIM_HORIZON 
        : Lambda.StartingPosition.LATEST,
    });

    // Add filter criteria if specified (using CfnEventSourceMapping for proper filter support)
    if (this.currentFilter) {
      const cfnEventSourceMapping = eventSourceMapping.node.defaultChild as Lambda.CfnEventSourceMapping;
      cfnEventSourceMapping.addPropertyOverride('FilterCriteria', {
        Filters: [{
          Pattern: JSON.stringify(this.currentFilter)
        }]
      });
    }

    // Reset filter and options for next chain
    this.currentFilter = undefined;
    this.currentOptions = undefined;

    return this;
  }

  /**
   * Add filter criteria for the next event source mapping
   * @param filterPattern - Filter pattern object
   * @returns this for method chaining
   * 
   * @example
   * // Filter by processing mode
   * .filter({ NewImage: { processingMode: { S: ["VOID_ONLY"] } } })
   * 
   * // Filter by multiple conditions (AND)
   * .filter({
   *   NewImage: {
   *     processingMode: { S: ["VOID_ONLY"] },
   *     hasAttachment59: { BOOL: [true] }
   *   }
   * })
   */
  filter(filterPattern: any): this {
    this.currentFilter = filterPattern;
    return this;
  }

  /**
   * Set options for the next event source mapping
   * @param options - Configuration options for the event source
   * @returns this for method chaining
   * 
   * @example
   * .withOptions({
   *   batchSize: 10,
   *   startingPosition: 'LATEST'
   * })
   */
  withOptions(options: {
    batchSize?: number;
    startingPosition?: 'LATEST' | 'TRIM_HORIZON';
  }): this {
    this.currentOptions = options;
    return this;
  }

  //   addStreamHandler(scope: string | string[], code: Function | string, options: any) {
  //     throw new Error(unimplementedError);
  //     // [ ] enable streams if not enabled already
  //     // [ ] create lambda
  //     // [ ] set lambda as handler for dynamo
  //   }

}

