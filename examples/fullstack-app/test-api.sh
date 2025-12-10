#!/bin/bash

# API Testing Script for Simple API
# Replace API_URL with your actual endpoint URL from CDK output

API_URL="https://api.example.invalid/dev"

echo "🚀 Testing Simple API endpoints..."
echo "API URL: $API_URL"
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to make HTTP requests and show results
test_endpoint() {
    local method=$1
    local endpoint=$2
    local data=$3
    local description=$4
    
    echo -e "${BLUE}Testing: $description${NC}"
    echo "Method: $method"
    echo "Endpoint: $endpoint"
    
    if [ -n "$data" ]; then
        echo "Data: $data"
        response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X $method \
            -H "Content-Type: application/json" \
            -d "$data" \
            "$API_URL$endpoint")
    else
        response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X $method \
            -H "Content-Type: application/json" \
            "$API_URL$endpoint")
    fi
    
    # Extract HTTP code and body
    http_code=$(echo "$response" | grep "HTTP_CODE:" | cut -d: -f2)
    body=$(echo "$response" | sed '/HTTP_CODE:/d')
    
    if [[ $http_code -ge 200 && $http_code -lt 300 ]]; then
        echo -e "${GREEN}✅ Success (HTTP $http_code)${NC}"
    else
        echo -e "${RED}❌ Failed (HTTP $http_code)${NC}"
    fi
    
    echo "Response:"
    echo "$body" | jq . 2>/dev/null || echo "$body"
    echo ""
    echo "----------------------------------------"
    echo ""
}

# Test 1: Get configuration
test_endpoint "GET" "/config" "" "Get API configuration"

# Test 2: Get all users (should be empty initially)
test_endpoint "GET" "/users" "" "Get all users"

# Test 3: Create a new user
user_data='{"name":"John Doe","email":"john@example.com","age":30}'
echo -e "${BLUE}Testing: Create new user${NC}"
echo "Method: POST"
echo "Endpoint: /users"
echo "Data: $user_data"

response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST \
    -H "Content-Type: application/json" \
    -d "$user_data" \
    "$API_URL/users")

# Extract HTTP code and body
http_code=$(echo "$response" | grep "HTTP_CODE:" | cut -d: -f2)
body=$(echo "$response" | sed '/HTTP_CODE:/d')

if [[ $http_code -ge 200 && $http_code -lt 300 ]]; then
    echo -e "${GREEN}✅ Success (HTTP $http_code)${NC}"
else
    echo -e "${RED}❌ Failed (HTTP $http_code)${NC}"
fi

echo "Response:"
echo "$body" | jq . 2>/dev/null || echo "$body"
echo ""
echo "----------------------------------------"
echo ""

# Extract user ID from response (basic parsing)
user_id=$(echo "$body" | grep -o '"userId":"[^"]*"' | cut -d'"' -f4 | head -1)
echo "Created user ID: $user_id"

# Test 4: Get specific user (using actual ID)
if [ -n "$user_id" ]; then
    test_endpoint "GET" "/users/$user_id" "" "Get specific user ($user_id)"
else
    echo "❌ Could not extract user ID, skipping specific user test"
fi

# Test 5: Create another user
user_data2='{"name":"Jane Smith","email":"jane@example.com","age":25}'
test_endpoint "POST" "/users" "$user_data2" "Create another user"
echo "Created second user ID: $user_id2"

# Test 6: Get all users again (should show both users)
test_endpoint "GET" "/users" "" "Get all users (after creating users)"

# Test 7: Delete a user (using actual ID)
if [ -n "$user_id" ]; then
    test_endpoint "DELETE" "/users/$user_id" "" "Delete user ($user_id)"
else
    echo "❌ Could not extract user ID, skipping delete test"
fi

# Test 8: Try to get deleted user (should fail)
if [ -n "$user_id" ]; then
    test_endpoint "GET" "/users/$user_id" "" "Try to get deleted user (should fail)"
else
    echo "❌ Could not extract user ID, skipping deleted user test"
fi

# Test 9: Get all users (should show only one user)
test_endpoint "GET" "/users" "" "Get all users (after deletion)"

echo "🏁 API testing completed!"