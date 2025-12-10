import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

import {
  FunctionConstruct,
  RestApiConstruct,
  DynamoCostruct,
} from 'devarchy-cdk'

export class SimpleApiStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Create DynamoDB table
    const usersTable = new DynamoCostruct(this, 'users-table')
    usersTable.addKeys('userId')

    // Create REST API
    const api = new RestApiConstruct(this, 'simple-api')

    // Enable CORS
    api.cors()

    // Mock endpoint for configuration
    api.get('/config', {
      json: {
        service: 'simple-api',
        version: '1.0.0',
        endpoints: ['/users', '/users/{userId}']
      }
    })

    // Get all users
    const getUsersFn = new FunctionConstruct(this, 'get-users')
    getUsersFn.code('./functions/get-users', {
      env: { TABLE_NAME: usersTable.table!.tableName }
    })
    api.get('/users')?.fn(getUsersFn)
    usersTable.table!.grantReadData(getUsersFn.handlerFn)

    // Get specific user
    const getUserFn = new FunctionConstruct(this, 'get-user')
    getUserFn.code('./functions/get-user', {
      env: { TABLE_NAME: usersTable.table!.tableName }
    })
    api.get('/users/{userId}')?.fn(getUserFn)
    usersTable.table!.grantReadData(getUserFn.handlerFn)

    // Create user
    const postUserFn = new FunctionConstruct(this, 'post-user')
    postUserFn.code('./functions/post-user', {
      env: { TABLE_NAME: usersTable.table!.tableName }
    })
    api.post('/users')?.fn(postUserFn)
    usersTable.table!.grantWriteData(postUserFn.handlerFn)

    // Delete user
    const deleteUserFn = new FunctionConstruct(this, 'delete-user')
    deleteUserFn.code('./functions/delete-user', {
      env: { TABLE_NAME: usersTable.table!.tableName }
    })
    api.delete('/users/{userId}')?.fn(deleteUserFn)
    usersTable.table!.grantWriteData(deleteUserFn.handlerFn)

    // Output API endpoint
    new cdk.CfnOutput(this, 'ApiEndpoint', {
      value: api.api.url,
      description: 'API Gateway endpoint URL',
    })

    // DynamoDB Stream Handler
    const dynamoStreamHandler = new FunctionConstruct(this, 'dynamo-stream-handler')

    dynamoStreamHandler.code('./functions/dynamo-stream-handler')
    dynamoStreamHandler.trigger(usersTable.table!)

    // Output table name
    new cdk.CfnOutput(this, 'TableName', {
      value: usersTable.table!.tableName,
      description: 'DynamoDB table name',
    })
  }
}
