#!/bin/bash

echo "Testing Kleros MCP HTTP Server"
echo "==============================="
echo ""

# Test 1: Health check
echo "Test 1: Health Check"
echo "--------------------"
curl -s http://localhost:3000/health | jq
echo ""
echo ""

# Test 2: Initialize (with proper Accept headers)
echo "Test 2: MCP Initialize"
echo "----------------------"
INIT_RESPONSE=$(curl -s -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test-client","version":"1.0.0"}}}' \
  -i)

echo "$INIT_RESPONSE" | grep -E "HTTP/|Mcp-Session-Id:"
echo ""

# Extract session ID
SESSION_ID=$(echo "$INIT_RESPONSE" | grep -i "mcp-session-id:" | cut -d' ' -f2 | tr -d '\r\n')
echo "Session ID extracted: $SESSION_ID"
echo ""

# Extract JSON response
JSON_RESPONSE=$(echo "$INIT_RESPONSE" | tail -n 1)
echo "Initialize Response:"
echo "$JSON_RESPONSE" | jq '.'
echo ""
echo ""

# Test 3: List tools
echo "Test 3: List Tools"
echo "------------------"
if [ -n "$SESSION_ID" ]; then
  curl -s -X POST http://localhost:3000/mcp \
    -H "Content-Type: application/json" \
    -H "Accept: application/json, text/event-stream" \
    -H "Mcp-Session-Id: $SESSION_ID" \
    -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}' | jq '.result.tools[] | {name: .name, title: .title}'
else
  echo "ERROR: No session ID, skipping"
fi
echo ""
echo ""

# Test 4: Query address tags
echo "Test 4: Query Address Tags (Uniswap V3 Router)"
echo "-----------------------------------------------"
if [ -n "$SESSION_ID" ]; then
  curl -s -X POST http://localhost:3000/mcp \
    -H "Content-Type: application/json" \
    -H "Accept: application/json, text/event-stream" \
    -H "Mcp-Session-Id: $SESSION_ID" \
    -d '{
      "jsonrpc":"2.0",
      "id":3,
      "method":"tools/call",
      "params":{
        "name":"kleros_query_address_tags",
        "arguments":{
          "addresses":["0xE592427A0AEce92De3Edee1F18E0157C05861564"],
          "chains":["1"],
          "response_format":"markdown"
        }
      }
    }' | jq -r '.result.content[0].text'
else
  echo "ERROR: No session ID, skipping"
fi
echo ""
echo ""

echo "==============================="
echo "All tests completed!"
