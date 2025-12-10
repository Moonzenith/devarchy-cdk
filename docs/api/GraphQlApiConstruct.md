# GraphQlApiConstruct

Simplified AWS AppSync GraphQL API wrapper that makes it easy to create GraphQL APIs with Lambda resolvers, DynamoDB data sources, and custom authorization.

## Overview

`GraphQlApiConstruct` provides a fluent API for creating AppSync GraphQL APIs with support for queries, mutations, subscriptions, Lambda resolvers, DynamoDB data sources, and Lambda authorizers.

## Constructor

```typescript
constructor(scope: Construct, id: string)
```

### Parameters

- `scope` - The parent construct
- `id` - Unique identifier for this construct

### Example

```typescript
import { GraphQlApiConstruct } from 'devarchy-cdk';

const api = new GraphQlApiConstruct(this, 'MyGraphQLApi');
```

## Methods

### schema()

Define the GraphQL schema for the API.

```typescript
schema(value: string): GraphQlApiConstruct
```

#### Parameters

- `value` - GraphQL schema as:
  - File path: `'./schema.graphql'`
  - Inline schema string

#### Returns

`GraphQlApiConstruct` - Returns this for chaining

#### Behavior

- If a file path is provided, uses that file
- If inline schema is provided, writes it to `{id}.schema.gql` and uses that file
- Must be called before defining queries, mutations, or subscriptions

#### Examples

**File Path:**

```typescript
const api = new GraphQlApiConstruct(this, 'MyApi');
api.schema('./graphql/schema.graphql');
```

**Inline Schema:**

```typescript
api.schema(`
  type User {
    id: ID!
    name: String!
    email: String!
  }

  type Query {
    getUser(id: ID!): User
    listUsers: [User]
  }

  type Mutation {
    createUser(name: String!, email: String!): User
    updateUser(id: ID!, name: String, email: String): User
    deleteUser(id: ID!): User
  }

  type Subscription {
    onUserCreated: User
      @aws_subscribe(mutations: ["createUser"])
  }
`);
```

### authorization()

Configure Lambda authorization for the API.

```typescript
authorization(handlerCode: string, options?: FunctionOptions): GraphQlApiConstruct
```

#### Parameters

- `handlerCode` - Lambda authorizer code as string, local path, or S3 URL
- `options` - Optional FunctionOptions

#### Returns

`GraphQlApiConstruct` - Returns this for chaining

#### Behavior

- Creates a Lambda authorizer function
- Sets authorization mode to LAMBDA
- Applies to all GraphQL operations

#### Example

```typescript
api.authorization(`async (event) => {
  const token = event.authorizationToken;
  
  // Validate token
  const isValid = await validateToken(token);
  
  if (!isValid) {
    throw new Error('Unauthorized');
  }
  
  return {
    isAuthorized: true,
    resolverContext: {
      userId: 'user-123',
      role: 'admin'
    }
  };
}`);
```

### query()

Define a GraphQL query resolver.

```typescript
query(name: string, handlerCode?: string, options?: FunctionOptions): GraphQlApiConstruct
```

#### Parameters

- `name` - Query field name (must match schema)
- `handlerCode` - Optional Lambda resolver code
- `options` - Optional FunctionOptions

#### Returns

`GraphQlApiConstruct` - Returns this for chaining

#### Behavior

- Creates a Lambda data source with the provided handler
- Creates a resolver connecting the query to the Lambda function
- If handlerCode is omitted, you must use `.table()` for DynamoDB data source

#### Examples

**Lambda Resolver:**

```typescript
api.query('getUser', `async (event) => {
  const { id } = event.arguments;
  
  // Fetch user from database
  const user = await getUserById(id);
  
  return user;
}`, {
  env: { TABLE_NAME: 'users' }
});
```

**Local File:**

```typescript
api.query('listUsers', './lambda/list-users');
```

**With DynamoDB (see table() method):**

```typescript
const table = new DynamoConstruct(this, 'UsersTable');
table.addKeys('id');

api.query('getUser').table(table.table);
```

### mutation()

Define a GraphQL mutation resolver.

```typescript
mutation(name: string, handlerCode?: string, options?: FunctionOptions): GraphQlApiConstruct
```

#### Parameters

- `name` - Mutation field name (must match schema)
- `handlerCode` - Optional Lambda resolver code
- `options` - Optional FunctionOptions

#### Returns

`GraphQlApiConstruct` - Returns this for chaining

#### Examples

**Create Operation:**

```typescript
api.mutation('createUser', `async (event) => {
  const { name, email } = event.arguments;
  
  const user = {
    id: generateId(),
    name,
    email,
    createdAt: new Date().toISOString()
  };
  
  await saveUser(user);
  
  return user;
}`);
```

**Update Operation:**

```typescript
api.mutation('updateUser', './lambda/update-user', {
  env: { TABLE_NAME: 'users' },
  timeout: Duration.seconds(30)
});
```

### subscription()

Define a GraphQL subscription.

```typescript
subscription(name: string): GraphQlApiConstruct
```

#### Parameters

- `name` - Subscription field name (must match schema)

#### Returns

`GraphQlApiConstruct` - Returns this for chaining

#### Note

Subscriptions are typically configured in the schema using `@aws_subscribe` directive rather than requiring resolver code.

#### Example

```typescript
// In schema
api.schema(`
  type Subscription {
    onUserCreated: User
      @aws_subscribe(mutations: ["createUser"])
  }
`);

// Register subscription
api.subscription('onUserCreated');
```

### table()

Use a DynamoDB table as a data source for the current operation.

```typescript
table(table: DynamoDB.Table): GraphQlApiConstruct
```

#### Parameters

- `table` - DynamoDB table to use as data source

#### Returns

`GraphQlApiConstruct` - Returns this for chaining

#### Behavior

- Creates a DynamoDB data source for the table
- Caches data sources to avoid duplicates
- Sets the current data source for subsequent operations

#### Example

```typescript
const usersTable = new DynamoConstruct(this, 'UsersTable');
usersTable.addKeys('id');

const api = new GraphQlApiConstruct(this, 'MyApi');
api.schema('./schema.graphql');

// Use DynamoDB data source
api.query('getUser').table(usersTable.table);
api.mutation('createUser').table(usersTable.table);
```

## Properties

### api

```typescript
api: AppSync.GraphqlApi
```

The underlying AppSync GraphQL API. Created when `schema()` is called.

## Complete Example

```typescript
import { Stack, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { GraphQlApiConstruct, DynamoConstruct } from 'devarchy-cdk';

export class MyStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);

    // Create DynamoDB table
    const usersTable = new DynamoConstruct(this, 'UsersTable');
    usersTable.addKeys('id');

    const postsTable = new DynamoConstruct(this, 'PostsTable');
    postsTable.addKeys('userId', 'postId');

    // Create GraphQL API
    const api = new GraphQlApiConstruct(this, 'MyGraphQLApi');

    // Define schema
    api.schema(`
      type User {
        id: ID!
        name: String!
        email: String!
        posts: [Post]
      }

      type Post {
        postId: ID!
        userId: ID!
        title: String!
        content: String!
        createdAt: String!
      }

      type Query {
        getUser(id: ID!): User
        listUsers: [User]
        getPost(userId: ID!, postId: ID!): Post
      }

      type Mutation {
        createUser(name: String!, email: String!): User
        updateUser(id: ID!, name: String, email: String): User
        deleteUser(id: ID!): User
        createPost(userId: ID!, title: String!, content: String!): Post
      }

      type Subscription {
        onUserCreated: User
          @aws_subscribe(mutations: ["createUser"])
        onPostCreated: Post
          @aws_subscribe(mutations: ["createPost"])
      }
    `);

    // Add Lambda authorization
    api.authorization('./lambda/authorizer');

    // User queries with Lambda resolvers
    api.query('getUser', `async (event) => {
      const { id } = event.arguments;
      const user = await getUser(id);
      
      // Fetch user's posts
      const posts = await getUserPosts(id);
      user.posts = posts;
      
      return user;
    }`, {
      env: {
        USERS_TABLE: usersTable.table.tableName,
        POSTS_TABLE: postsTable.table.tableName
      },
      access: [
        (lambda) => usersTable.table.grantReadData(lambda.handlerFn),
        (lambda) => postsTable.table.grantReadData(lambda.handlerFn)
      ]
    });

    api.query('listUsers', './lambda/list-users', {
      env: { TABLE_NAME: usersTable.table.tableName },
      access: [
        (lambda) => usersTable.table.grantReadData(lambda.handlerFn)
      ]
    });

    // User mutations
    api.mutation('createUser', './lambda/create-user', {
      env: { TABLE_NAME: usersTable.table.tableName },
      access: [
        (lambda) => usersTable.table.grantWriteData(lambda.handlerFn)
      ]
    });

    api.mutation('updateUser', './lambda/update-user', {
      env: { TABLE_NAME: usersTable.table.tableName },
      access: [
        (lambda) => usersTable.table.grantWriteData(lambda.handlerFn)
      ]
    });

    // Post operations with DynamoDB data source
    api.query('getPost').table(postsTable.table);
    api.mutation('createPost').table(postsTable.table);

    // Register subscriptions
    api.subscription('onUserCreated');
    api.subscription('onPostCreated');
  }
}
```

## AppSync Event Structure

Lambda resolvers receive events with this structure:

```typescript
{
  arguments: {
    // GraphQL field arguments
    [key: string]: any
  },
  identity: {
    // Caller identity information
    sub: string,
    username: string,
    claims: { [key: string]: any }
  },
  source: {
    // Parent object (for nested resolvers)
    [key: string]: any
  },
  request: {
    headers: { [key: string]: string }
  },
  info: {
    fieldName: string,
    parentTypeName: string,
    variables: { [key: string]: any }
  }
}
```

## Lambda Authorizer Event Structure

```typescript
{
  authorizationToken: string,
  requestContext: {
    apiId: string,
    accountId: string,
    requestId: string
  }
}
```

## Lambda Authorizer Response

```typescript
{
  isAuthorized: boolean,
  resolverContext?: {
    // Custom context passed to resolvers
    [key: string]: any
  },
  deniedFields?: string[],
  ttlOverride?: number
}
```

## Best Practices

1. **Define schema first** - Always call `schema()` before defining resolvers
2. **Use DynamoDB data sources** - Direct DynamoDB integration is faster than Lambda
3. **Batch operations** - Use DataLoader pattern in Lambda resolvers to avoid N+1 queries
4. **Cache authorization** - Use `ttlOverride` in authorizer response to cache auth decisions
5. **Use subscriptions wisely** - Subscriptions maintain WebSocket connections; monitor costs
6. **Validate input** - Always validate arguments in resolvers
7. **Handle errors** - Return proper GraphQL errors with meaningful messages
8. **Use resolver context** - Pass user information from authorizer to resolvers
9. **Enable logging** - AppSync provides detailed CloudWatch logs
10. **Monitor performance** - Use X-Ray tracing to identify slow resolvers

## Limitations

- DynamoDB data source resolvers require manual VTL template configuration (not fully abstracted)
- Only Lambda and DynamoDB data sources are currently supported
- HTTP data sources are not yet supported
- Pipeline resolvers are not yet supported
- Caching configuration is not exposed
- Only Lambda authorization is supported (not Cognito User Pools or OIDC)

## GraphQL Client Example

```typescript
// Using Apollo Client
import { ApolloClient, InMemoryCache, gql } from '@apollo/client';

const client = new ApolloClient({
  uri: 'https://appsync.example.invalid/graphql',
  headers: {
    'x-api-key': 'your-api-key'
  },
  cache: new InMemoryCache()
});

// Query
const { data } = await client.query({
  query: gql`
    query GetUser($id: ID!) {
      getUser(id: $id) {
        id
        name
        email
        posts {
          postId
          title
        }
      }
    }
  `,
  variables: { id: 'user-123' }
});

// Mutation
await client.mutate({
  mutation: gql`
    mutation CreateUser($name: String!, $email: String!) {
      createUser(name: $name, email: $email) {
        id
        name
        email
      }
    }
  `,
  variables: {
    name: 'John Doe',
    email: 'john@example.com'
  }
});

// Subscription
client.subscribe({
  query: gql`
    subscription OnUserCreated {
      onUserCreated {
        id
        name
        email
      }
    }
  `
}).subscribe({
  next: ({ data }) => {
    console.log('New user:', data.onUserCreated);
  }
});
```
