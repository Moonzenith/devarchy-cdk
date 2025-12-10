# TinyGraphDB

Similar to TinyVector, this graph db runs in a lambda function and other data store, perhaps DynamoDB or S3.




```mermaid
graph TD
  node_2 --links_to--> node_1
  node_1 --links_to--> node_4
  node_1 --links_to--> node_3
  ramon --links_to--> node_5
  node_5 --links_to--> node_4
  node_5 --links_to--> node_3
  node_1 --links_to--> node_5
  node_5 --links_to--> node_1
```