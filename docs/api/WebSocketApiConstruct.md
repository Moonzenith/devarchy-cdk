# WebSocketApiConstruct

Simplified API Gateway WebSocket API wrapper that makes it easy to create real-time bidirectional communication APIs with Lambda integration.

## Overview

`WebSocketApiConstruct` provides a fluent API for creating WebSocket APIs with automatic stage deployment and Lambda route handlers for real-time applications.

## Constructor

```typescript
constructor(scope: Construct, id: string)
```

### Parameters

- `scope` - The parent construct
- `id` - Unique identifier for this construct

### Behavior

- Creates a WebSocket API
- Automatically creates a dev stage with auto-deployment enabled
- Outputs the WebSocket URL as a CloudFormation output

### Example

```typescript
import { WebSocketApiConstruct } from 'devarchy-cdk';

const wsApi = new WebSocketApiConstruct(this, 'MyWebSocketApi');
```

## Methods

### addRoute()

Add a route with a Lambda handler to the WebSocket API.

```typescript
addRoute(routeName: string, handler: Lambda.Function): void
```

#### Parameters

- `routeName` - Route key (e.g., '$connect', '$disconnect', '$default', or custom routes)
- `handler` - Lambda function to handle the route (accepts `Lambda.Function` or `FunctionConstruct.handlerFn`)

#### Note

Currently accepts `Lambda.Function`. If using `FunctionConstruct`, pass the `.handlerFn` property:

```typescript
const fn = new FunctionConstruct(this, 'MyHandler');
fn.code('./lambda/handler');

wsApi.addRoute('$connect', fn.handlerFn);  // Pass .handlerFn
```

#### Special Routes

- `$connect` - Called when a client connects
- `$disconnect` - Called when a client disconnects
- `$default` - Called when no other route matches
- Custom routes - Called when client sends messages with matching route key

#### Examples

**Connection Handler:**

```typescript
const connectFn = new FunctionConstruct(this, 'ConnectHandler');
connectFn.code(`async (event) => {
  const connectionId = event.requestContext.connectionId;
  console.log('Client connected:', connectionId);
  
  // Store connection in database
  await saveConnection(connectionId);
  
  return { statusCode: 200 };
}`);

wsApi.addRoute('$connect', connectFn.handlerFn);
```

**Disconnect Handler:**

```typescript
const disconnectFn = new FunctionConstruct(this, 'DisconnectHandler');
disconnectFn.code(`async (event) => {
  const connectionId = event.requestContext.connectionId;
  console.log('Client disconnected:', connectionId);
  
  // Remove connection from database
  await removeConnection(connectionId);
  
  return { statusCode: 200 };
}`);

wsApi.addRoute('$disconnect', disconnectFn.handlerFn);
```

**Default Handler:**

```typescript
const defaultFn = new FunctionConstruct(this, 'DefaultHandler');
defaultFn.code(`async (event) => {
  const connectionId = event.requestContext.connectionId;
  const body = JSON.parse(event.body);
  
  console.log('Received message:', body);
  
  // Echo message back to client
  await sendMessage(connectionId, body);
  
  return { statusCode: 200 };
}`);

wsApi.addRoute('$default', defaultFn.handlerFn);
```

**Custom Route:**

```typescript
const chatFn = new FunctionConstruct(this, 'ChatHandler');
chatFn.code(`async (event) => {
  const connectionId = event.requestContext.connectionId;
  const message = JSON.parse(event.body);
  
  // Broadcast to all connected clients
  const connections = await getAllConnections();
  
  for (const conn of connections) {
    if (conn.connectionId !== connectionId) {
      await sendMessage(conn.connectionId, message);
    }
  }
  
  return { statusCode: 200 };
}`);

wsApi.addRoute('chat', chatFn.handlerFn);
```

**Using Local Files:**

```typescript
const connectFn = new FunctionConstruct(this, 'ConnectHandler');
connectFn.code('./lambda/websocket/connect');

const disconnectFn = new FunctionConstruct(this, 'DisconnectHandler');
disconnectFn.code('./lambda/websocket/disconnect');

const chatFn = new FunctionConstruct(this, 'ChatHandler');
chatFn.code('./lambda/websocket/chat');

wsApi.addRoute('$connect', connectFn.handlerFn);
wsApi.addRoute('$disconnect', disconnectFn.handlerFn);
wsApi.addRoute('chat', chatFn.handlerFn);
```

## Properties

### api

```typescript
api: ApiGatewayV2.WebSocketApi
```

The underlying API Gateway WebSocket API.

## Complete Example

```typescript
import { Stack } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { WebSocketApiConstruct, FunctionConstruct, DynamoConstruct } from 'devarchy-cdk';

export class MyStack extends Stack {
  constructor(scope: Construct, id: string) {
    super(scope, id);

    // Create DynamoDB table for connections
    const connectionsTable = new DynamoConstruct(this, 'ConnectionsTable');
    connectionsTable.addKeys('connectionId');

    // Create WebSocket API
    const wsApi = new WebSocketApiConstruct(this, 'ChatApi');

    // Connection handler - stores connection in DynamoDB
    const connectFn = new FunctionConstruct(this, 'ConnectHandler');
    connectFn.code('./lambda/websocket/connect', {
      env: { TABLE_NAME: connectionsTable.table.tableName },
      access: [
        (lambda) => connectionsTable.table.grantWriteData(lambda.handlerFn)
      ]
    });
    wsApi.addRoute('$connect', connectFn.handlerFn);

    // Disconnect handler - removes connection from DynamoDB
    const disconnectFn = new FunctionConstruct(this, 'DisconnectHandler');
    disconnectFn.code('./lambda/websocket/disconnect', {
      env: { TABLE_NAME: connectionsTable.table.tableName },
      access: [
        (lambda) => connectionsTable.table.grantWriteData(lambda.handlerFn)
      ]
    });
    wsApi.addRoute('$disconnect', disconnectFn.handlerFn);

    // Chat message handler - broadcasts to all connections
    const chatFn = new FunctionConstruct(this, 'ChatHandler');
    chatFn.code('./lambda/websocket/chat', {
      env: {
        TABLE_NAME: connectionsTable.table.tableName,
        API_ENDPOINT: wsApi.api.apiEndpoint
      },
      access: [
        (lambda) => connectionsTable.table.grantReadData(lambda.handlerFn),
        (lambda) => {
          // Grant permission to post to connections
          lambda.handlerFn.addToRolePolicy(new PolicyStatement({
            actions: ['execute-api:ManageConnections'],
            resources: [`arn:aws:execute-api:${this.region}:${this.account}:${wsApi.api.apiId}/*`]
          }));
        }
      ]
    });
    wsApi.addRoute('chat', chatFn.handlerFn);
  }
}
```

## Handler Code Examples

Here are the handler implementations referenced in the complete example above:

### Connect Handler (`./lambda/websocket/connect.js`)

```javascript
const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');
const dynamodb = new DynamoDBClient({});

exports.handler = async (event) => {
  const connectionId = event.requestContext.connectionId;
  const timestamp = new Date().toISOString();
  
  try {
    await dynamodb.send(new PutItemCommand({
      TableName: process.env.TABLE_NAME,
      Item: {
        connectionId: { S: connectionId },
        timestamp: { S: timestamp }
      }
    }));
    
    return { statusCode: 200 };
  } catch (error) {
    console.error('Error storing connection:', error);
    return { statusCode: 500 };
  }
};
```

### Disconnect Handler (`./lambda/websocket/disconnect.js`)

```javascript
const { DynamoDBClient, DeleteItemCommand } = require('@aws-sdk/client-dynamodb');
const dynamodb = new DynamoDBClient({});

exports.handler = async (event) => {
  const connectionId = event.requestContext.connectionId;
  
  try {
    await dynamodb.send(new DeleteItemCommand({
      TableName: process.env.TABLE_NAME,
      Key: {
        connectionId: { S: connectionId }
      }
    }));
    
    return { statusCode: 200 };
  } catch (error) {
    console.error('Error removing connection:', error);
    return { statusCode: 500 };
  }
};
```

### Chat Handler (`./lambda/websocket/chat.js`)

```javascript
const { DynamoDBClient, ScanCommand } = require('@aws-sdk/client-dynamodb');
const { ApiGatewayManagementApiClient, PostToConnectionCommand } = require('@aws-sdk/client-apigatewaymanagementapi');

const dynamodb = new DynamoDBClient({});
const apigw = new ApiGatewayManagementApiClient({
  endpoint: process.env.API_ENDPOINT
});

exports.handler = async (event) => {
  const connectionId = event.requestContext.connectionId;
  const message = JSON.parse(event.body);
  
  try {
    // Get all connections
    const result = await dynamodb.send(new ScanCommand({
      TableName: process.env.TABLE_NAME
    }));
    
    // Broadcast to all connections except sender
    const postPromises = result.Items
      .filter(item => item.connectionId.S !== connectionId)
      .map(async (item) => {
        try {
          await apigw.send(new PostToConnectionCommand({
            ConnectionId: item.connectionId.S,
            Data: JSON.stringify(message)
          }));
        } catch (error) {
          if (error.statusCode === 410) {
            // Connection is stale, remove from database
            console.log('Removing stale connection:', item.connectionId.S);
            await dynamodb.send(new DeleteItemCommand({
              TableName: process.env.TABLE_NAME,
              Key: { connectionId: { S: item.connectionId.S } }
            }));
          }
        }
      });
    
    await Promise.all(postPromises);
    
    return { statusCode: 200 };
  } catch (error) {
    console.error('Error broadcasting message:', error);
    return { statusCode: 500 };
  }
};
```

## WebSocket Event Structure

Lambda handlers receive events with this structure:

```typescript
{
  requestContext: {
    routeKey: string,           // e.g., '$connect', '$disconnect', 'chat'
    messageId: string,
    eventType: 'CONNECT' | 'DISCONNECT' | 'MESSAGE',
    extendedRequestId: string,
    requestTime: string,
    messageDirection: 'IN',
    stage: string,
    connectedAt: number,
    requestTimeEpoch: number,
    identity: {
      sourceIp: string,
      userAgent: string
    },
    requestId: string,
    domainName: string,
    connectionId: string,       // Unique connection identifier
    apiId: string
  },
  body?: string,                // Message body (for MESSAGE events)
  isBase64Encoded: boolean
}
```

## Sending Messages to Clients

To send messages back to clients, use the API Gateway Management API:

```typescript
import { ApiGatewayManagementApi } from 'aws-sdk';

const apigwManagementApi = new ApiGatewayManagementApi({
  endpoint: process.env.API_ENDPOINT
});

async function sendMessage(connectionId: string, data: any) {
  try {
    await apigwManagementApi.postToConnection({
      ConnectionId: connectionId,
      Data: JSON.stringify(data)
    }).promise();
  } catch (error) {
    if (error.statusCode === 410) {
      // Connection is gone, remove from database
      console.log('Connection gone:', connectionId);
    }
    throw error;
  }
}
```

## Client-Side Usage

### JavaScript/TypeScript Client

```typescript
// Connect to WebSocket
const ws = new WebSocket('wss://api.example.invalid/dev');

// Connection opened
ws.addEventListener('open', (event) => {
  console.log('Connected to WebSocket');
  
  // Send message with route key
  ws.send(JSON.stringify({
    action: 'chat',
    message: 'Hello, World!'
  }));
});

// Listen for messages
ws.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  console.log('Received:', data);
});

// Connection closed
ws.addEventListener('close', (event) => {
  console.log('Disconnected from WebSocket');
});

// Error handling
ws.addEventListener('error', (error) => {
  console.error('WebSocket error:', error);
});
```

### React Hook Example

```typescript
import { useEffect, useState } from 'react';

function useWebSocket(url: string) {
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [messages, setMessages] = useState<any[]>([]);

  useEffect(() => {
    const socket = new WebSocket(url);

    socket.addEventListener('open', () => {
      console.log('Connected');
      setWs(socket);
    });

    socket.addEventListener('message', (event) => {
      const data = JSON.parse(event.data);
      setMessages(prev => [...prev, data]);
    });

    socket.addEventListener('close', () => {
      console.log('Disconnected');
      setWs(null);
    });

    return () => {
      socket.close();
    };
  }, [url]);

  const sendMessage = (action: string, data: any) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ action, ...data }));
    }
  };

  return { ws, messages, sendMessage };
}

// Usage
function ChatComponent() {
  const { messages, sendMessage } = useWebSocket('wss://api.example.invalid/dev');

  const handleSend = () => {
    sendMessage('chat', { message: 'Hello!' });
  };

  return (
    <div>
      {messages.map((msg, i) => (
        <div key={i}>{msg.message}</div>
      ))}
      <button onClick={handleSend}>Send</button>
    </div>
  );
}
```

## Best Practices

1. **Store connections** - Use DynamoDB to track active connections
2. **Handle disconnections** - Always implement $disconnect handler to clean up
3. **Validate messages** - Validate and sanitize all incoming messages
4. **Handle stale connections** - Check for 410 errors when posting to connections
5. **Use connection IDs** - Never trust client-provided identifiers; use connectionId
6. **Implement reconnection** - Clients should automatically reconnect on disconnect
7. **Rate limit** - Implement rate limiting to prevent abuse
8. **Monitor costs** - WebSocket connections are billed per minute; monitor usage
9. **Use custom routes** - Define specific routes for different message types
10. **Broadcast efficiently** - Batch connection lookups and parallel message sending

## Common Patterns

### Broadcast to All Connections

```typescript
async function broadcastToAll(message: any, excludeConnectionId?: string) {
  // Get all connections from DynamoDB
  const connections = await getAllConnections();
  
  // Send to all connections in parallel
  await Promise.all(
    connections
      .filter(conn => conn.connectionId !== excludeConnectionId)
      .map(conn => sendMessage(conn.connectionId, message))
  );
}
```

### Room-Based Messaging

```typescript
// Store room membership in DynamoDB
async function sendToRoom(roomId: string, message: any) {
  const connections = await getConnectionsByRoom(roomId);
  
  await Promise.all(
    connections.map(conn => sendMessage(conn.connectionId, message))
  );
}
```

### Presence Tracking

```typescript
// On connect
await updatePresence(userId, 'online');

// On disconnect
await updatePresence(userId, 'offline');

// Broadcast presence changes
await broadcastToAll({
  type: 'presence',
  userId,
  status: 'online'
});
```

## Limitations

- Maximum connection duration: 2 hours
- Maximum message size: 128 KB
- Maximum frame size: 32 KB
- Idle connection timeout: 10 minutes
- Only Lambda integrations are currently supported
- DynamoDB, SQS, and other direct integrations are not yet supported
- Custom authorizers are not yet supported

## Troubleshooting

### Connection Fails

- Check that the WebSocket URL is correct
- Verify CORS settings if connecting from browser
- Check CloudWatch logs for Lambda errors

### Messages Not Received

- Verify the route key matches the handler
- Check that the Lambda has permission to post to connections
- Ensure the API endpoint is correctly configured

### Stale Connections

- Implement proper disconnect handling
- Check for 410 errors when posting
- Clean up connections from database on error
