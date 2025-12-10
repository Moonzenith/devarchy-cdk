import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

import {
  FunctionConstruct,
  RestApiConstruct,
  DynamoCostruct,
  WebAppConstruct,
} from 'devarchy-cdk'

export class SimpleApiStack extends cdk.Stack {
  private usersTable: DynamoCostruct;
  private api: RestApiConstruct;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Create infrastructure components
    this.createDatabase();
    this.createApi();
    this.createStreamHandler();
    this.createWebApp();
    this.createOutputs();
  }

  private createDatabase() {
    this.usersTable = new DynamoCostruct(this, 'users-table');
    this.usersTable.addKeys('userId');
  }

  private createApi() {
    this.api = new RestApiConstruct(this, 'simple-api');
    this.api.cors({
      allowOrigins: ['*'],
      allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowHeaders: ['*']
    });

    // Setup API endpoints
    this.setupConfigEndpoint();
    this.setupUsersEndpoints();
  }

  private setupConfigEndpoint() {
    this.api.get('/config', {
      json: {
        service: 'simple-api',
        version: '1.0.0',
        endpoints: ['/users', '/users/{userId}']
      }
    });
  }

  private setupUsersEndpoints() {
    // Get all users
    const getUsersFn = new FunctionConstruct(this, 'get-users');
    getUsersFn.code('./functions/get-users', {
      env: { TABLE_NAME: this.usersTable.table!.tableName }
    });
    this.api.get('/users')?.fn(getUsersFn);
    this.usersTable.table!.grantReadData(getUsersFn.handlerFn);

    // Get specific user
    const getUserFn = new FunctionConstruct(this, 'get-user');
    getUserFn.code('./functions/get-user', {
      env: { TABLE_NAME: this.usersTable.table!.tableName }
    });
    this.api.get('/users/{userId}')?.fn(getUserFn);
    this.usersTable.table!.grantReadData(getUserFn.handlerFn);

    // Create user
    const postUserFn = new FunctionConstruct(this, 'post-user');
    postUserFn.code('./functions/post-user', {
      env: { TABLE_NAME: this.usersTable.table!.tableName }
    });
    this.api.post('/users')?.fn(postUserFn);
    this.usersTable.table!.grantWriteData(postUserFn.handlerFn);

    // Delete user
    const deleteUserFn = new FunctionConstruct(this, 'delete-user');
    deleteUserFn.code('./functions/delete-user', {
      env: { TABLE_NAME: this.usersTable.table!.tableName }
    });
    this.api.delete('/users/{userId}')?.fn(deleteUserFn);
    this.usersTable.table!.grantWriteData(deleteUserFn.handlerFn);
  }

  private createStreamHandler() {
    const dynamoStreamHandler = new FunctionConstruct(this, 'dynamo-stream-handler');
    dynamoStreamHandler.code('./functions/dynamo-stream-handler');
    dynamoStreamHandler.trigger(this.usersTable.table!);
  }

  private createWebApp() {
    const webApp = new WebAppConstruct(this, 'web-app');
    webApp
      .run('./webapp', 'ls')
      .addAssets('./webapp');
  }

  private createOutputs() {
    new cdk.CfnOutput(this, 'ApiEndpoint', {
      value: this.api.api.url,
      description: 'API Gateway endpoint URL',
    });

    new cdk.CfnOutput(this, 'TableName', {
      value: this.usersTable.table!.tableName,
      description: 'DynamoDB table name',
    });
  }
}
