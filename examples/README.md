# DevArchy CDK Examples

This directory contains complete working examples that demonstrate how to use DevArchy CDK constructs to build real-world applications. Each example includes full source code, deployment instructions, and detailed explanations.

## Available Examples

### 🚀 [Simple REST API](./simple-rest-api/)

**Status:** ✅ Complete  
**Difficulty:** Beginner  
**Constructs Used:** RestApiConstruct, FunctionConstruct, DynamoCostruct

A basic CRUD REST API that demonstrates the fundamentals of building serverless APIs with DevArchy CDK. Perfect for getting started with the library.

**What you'll learn:**
- Creating REST APIs with Lambda integration
- Setting up DynamoDB tables with streams
- Implementing CRUD operations
- Using mock integrations for rapid prototyping
- Handling CORS configuration
- Real-time data processing with DynamoDB streams

**Features:**
- User management API (create, read, delete)
- DynamoDB stream processing
- Automated testing scripts
- Mock endpoints for configuration
- Comprehensive error handling

[View Example →](./simple-rest-api/)

---

### 🌐 [Fullstack Application](./fullstack-app/)

**Status:** ✅ Complete  
**Difficulty:** Intermediate  
**Constructs Used:** WebAppConstruct, RestApiConstruct, FunctionConstruct, DynamoCostruct, AuthConstruct

A complete fullstack web application with frontend, backend API, database, and user authentication. Demonstrates how to build production-ready applications.

**What you'll learn:**
- Deploying static websites with CloudFront
- Integrating frontend with backend APIs
- User authentication with Cognito
- Custom domain configuration
- Asset deployment and build processes
- End-to-end application architecture

**Features:**
- React/Vue.js frontend hosting
- User registration and authentication
- Protected API endpoints
- Real-time updates
- Custom domain with SSL
- Automated build and deployment

[View Example →](./fullstack-app/)

---

### ⚡ [Serverless Backend](./serverless-backend/)

**Status:** 🚧 Coming Soon  
**Difficulty:** Advanced  
**Constructs Used:** FunctionConstruct, DynamoCostruct, WebSocketApiConstruct, EventBridgeConstruct

An event-driven serverless backend architecture demonstrating real-time communication, event processing, and microservices patterns.

**What you'll learn:**
- Event-driven architecture patterns
- Real-time WebSocket communication
- Microservices with Lambda
- Event sourcing with DynamoDB
- Cross-service communication
- Monitoring and observability

**Features:**
- WebSocket real-time messaging
- Event-driven data processing
- Microservices architecture
- Message queuing and routing
- Real-time notifications
- Scalable event processing

*This example is currently in development. Check back soon!*

---

## Getting Started

Each example is self-contained and includes:

- **README.md** - Detailed setup and deployment instructions
- **Source Code** - Complete, working implementation
- **Testing Scripts** - Automated tests to verify functionality
- **Documentation** - Architecture explanations and code walkthroughs

### Prerequisites

Before running any example, ensure you have:

- **Node.js** 18.x or later
- **AWS CLI** configured with appropriate credentials
- **AWS CDK CLI** installed globally (`npm install -g aws-cdk`)
- **An AWS account** with sufficient permissions

### Quick Start

1. **Choose an example** based on your experience level and learning goals
2. **Navigate to the example directory**:
   ```bash
   cd examples/simple-rest-api  # or your chosen example
   ```
3. **Follow the README** in that directory for specific setup instructions
4. **Deploy and test** the example application

### Example Difficulty Levels

- **🟢 Beginner** - New to AWS or serverless development
- **🟡 Intermediate** - Familiar with basic AWS services
- **🔴 Advanced** - Experienced with cloud architecture patterns

## Learning Path

We recommend following this progression:

1. **Start with Simple REST API** - Learn the basics of DevArchy CDK
2. **Build the Fullstack Application** - Understand frontend-backend integration
3. **Explore Serverless Backend** - Master advanced event-driven patterns

## Example Structure

Each example follows a consistent structure:

```
example-name/
├── README.md              # Setup and usage instructions
├── bin/                   # CDK app entry point
├── lib/                   # Stack definitions
├── functions/             # Lambda function code
├── webapp/               # Frontend code (if applicable)
├── test/                 # Unit tests
├── test-*.js             # Integration test scripts
├── package.json          # Dependencies
├── tsconfig.json         # TypeScript configuration
└── cdk.json              # CDK configuration
```

## Testing Examples

Each example includes automated testing scripts to verify functionality:

- **Unit Tests** - Test individual components (`npm test`)
- **Integration Tests** - Test deployed resources (`node test-api.js`)
- **End-to-End Tests** - Test complete user workflows

## Deployment Tips

### Cost Management

- Examples use **pay-per-request** billing where possible
- **Clean up resources** after testing (`npx cdk destroy`)
- Monitor AWS costs in the billing console

### Security Best Practices

- Examples follow AWS security best practices
- Use **least privilege** IAM permissions
- Enable **encryption** for data at rest and in transit
- Configure **CORS** appropriately for your use case

### Troubleshooting

Common issues and solutions:

- **Bootstrap Error**: Run `npx cdk bootstrap` in your AWS region
- **Permission Denied**: Ensure your AWS credentials have sufficient permissions
- **Build Failures**: Check Node.js version and run `npm install`
- **Deployment Timeout**: Some resources take time to create; wait and retry

## Contributing Examples

We welcome contributions of new examples! If you have an interesting use case or pattern, please:

1. **Follow the existing structure** and documentation standards
2. **Include comprehensive testing** and error handling
3. **Add clear explanations** of concepts and patterns
4. **Submit a pull request** with your example

See our [Contributing Guide](../CONTRIBUTING.md) for detailed guidelines.

## Support

If you encounter issues with any example:

- **Check the example's README** for troubleshooting tips
- **Search existing issues** on GitHub
- **Create a new issue** with detailed error information
- **Join our community discussions** for help and tips

## Additional Resources

- [DevArchy CDK Documentation](../docs/)
- [API Reference](../docs/api/)
- [Best Practices Guide](../docs/guides/best-practices.md)
- [Troubleshooting Guide](../docs/troubleshooting.md)
- [GitHub Repository](https://github.com/diegotorres0303/devarchy-cdk)

---

Happy building! 🚀