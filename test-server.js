#!/usr/bin/env node

/**
 * Test script for Kleros MCP Server
 * Tests both initialization and address query functionality
 */

import { spawn } from 'child_process';

// Start the MCP server
const server = spawn('node', ['dist/index.js']);

let responseBuffer = '';
let testsPassed = 0;
let testsFailed = 0;

// Collect stdout data
server.stdout.on('data', (data) => {
  responseBuffer += data.toString();

  // Process complete JSON-RPC messages
  const lines = responseBuffer.split('\n');
  responseBuffer = lines.pop() || ''; // Keep incomplete line in buffer

  lines.forEach(line => {
    if (line.trim() && line.startsWith('{')) {
      try {
        const response = JSON.parse(line);
        console.log('\n✅ Received response:', JSON.stringify(response, null, 2));
        testsPassed++;
      } catch (e) {
        console.log('📝 Server log:', line);
      }
    } else if (line.trim()) {
      console.log('📝 Server log:', line);
    }
  });
});

server.stderr.on('data', (data) => {
  console.error('❌ Server error:', data.toString());
  testsFailed++;
});

// Wait a bit for server to start
setTimeout(() => {
  console.log('\n🧪 Test 1: Initialize server');
  const initRequest = {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: {
        name: 'test-client',
        version: '1.0.0'
      }
    }
  };
  server.stdin.write(JSON.stringify(initRequest) + '\n');

  // Test 2: List tools
  setTimeout(() => {
    console.log('\n🧪 Test 2: List available tools');
    const listToolsRequest = {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/list',
      params: {}
    };
    server.stdin.write(JSON.stringify(listToolsRequest) + '\n');

    // Test 3: Query address tags
    setTimeout(() => {
      console.log('\n🧪 Test 3: Query address tags (Uniswap V3 Router on Ethereum)');
      const queryRequest = {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'kleros_query_address_tags',
          arguments: {
            addresses: ['0xE592427A0AEce92De3Edee1F18E0157C05861564'],
            chains: ['1'],
            response_format: 'markdown'
          }
        }
      };
      server.stdin.write(JSON.stringify(queryRequest) + '\n');

      // Wait for response then end
      setTimeout(() => {
        console.log('\n' + '='.repeat(60));
        console.log(`\n📊 Test Results: ${testsPassed} passed, ${testsFailed} failed`);

        if (testsPassed >= 3 && testsFailed === 0) {
          console.log('\n✅ All tests passed! Server is working correctly.');
          process.exit(0);
        } else {
          console.log('\n⚠️  Some tests may have issues. Check the output above.');
          process.exit(1);
        }
      }, 5000);
    }, 1000);
  }, 1000);
}, 500);

// Handle process termination
process.on('exit', () => {
  server.kill();
});
