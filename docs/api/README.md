# API Documentation

This directory contains detailed API documentation for all DevArchy CDK constructs.

## Available Constructs

- [FunctionConstruct](./FunctionConstruct.md) - Simplified Lambda function wrapper
- [DynamoCostruct](./DynamoCostruct.md) - Simplified DynamoDB table wrapper
- [BucketConstruct](./BucketConstruct.md) - Simplified S3 bucket wrapper
- [RestApiConstruct](./RestApiConstruct.md) - Simplified API Gateway REST API wrapper
- [WebAppConstruct](./WebAppConstruct.md) - Simplified CloudFront + S3 static website hosting
- [GraphQlApiConstruct](./GraphQlApiConstruct.md) - Simplified AppSync GraphQL API wrapper
- [WebSocketApiConstruct](./WebSocketApiConstruct.md) - Simplified API Gateway WebSocket API wrapper

## Documentation Template

Each construct documentation follows this structure:

1. **Overview** - Purpose and use cases
2. **Constructor** - Parameters and initialization
3. **Methods** - Public methods with parameters and return types
4. **Properties** - Public properties
5. **Usage Examples** - Code examples demonstrating common patterns
6. **Integration** - How to integrate with other constructs
