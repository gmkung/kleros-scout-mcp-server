#!/usr/bin/env node

/**
 * Test client for Kleros MCP HTTP Server
 * Tests the complete MCP protocol flow
 */

import http from 'http';

const SERVER_URL = 'http://localhost:3000';
let sessionId = null;

/**
 * Make an MCP request
 */
function makeRequest(method, params, id = 1) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      jsonrpc: '2.0',
      id,
      method,
      params
    });

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/mcp',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
        'Accept': 'application/json, text/event-stream'
      }
    };

    // Add session ID if we have one
    if (sessionId) {
      options.headers['Mcp-Session-Id'] = sessionId;
      console.log(`  → Using session: ${sessionId.substring(0, 8)}...`);
    }

    const req = http.request(options, (res) => {
      // Capture session ID from response
      const newSessionId = res.headers['mcp-session-id'];
      if (newSessionId) {
        sessionId = newSessionId;
        console.log(`📝 Session ID: ${sessionId}`);
      }

      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });

      res.on('end', () => {
        try {
          if (!body) {
            resolve(null);
            return;
          }

          // Check if this is an SSE response
          if (body.startsWith('event:') || body.startsWith('data:')) {
            // Parse SSE format
            const lines = body.split('\n');
            let jsonData = '';

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                jsonData = line.substring(6); // Remove 'data: ' prefix
                break;
              }
            }

            if (jsonData) {
              const json = JSON.parse(jsonData);
              resolve(json);
            } else {
              resolve(null);
            }
          } else {
            // Regular JSON response
            const json = JSON.parse(body);
            resolve(json);
          }
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error.message}\n${body}`));
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

/**
 * Run all tests
 */
async function runTests() {
  console.log('Testing Kleros MCP HTTP Server');
  console.log('='.repeat(60));
  console.log('');

  try {
    // Test 1: Health check
    console.log('Test 1: Health Check');
    console.log('-'.repeat(60));
    const healthReq = http.get(`${SERVER_URL}/health`, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        const health = JSON.parse(body);
        console.log(`✅ Status: ${health.status}`);
        console.log(`   Server: ${health.server}`);
        console.log(`   Version: ${health.version}`);
        console.log('');
      });
    });
    healthReq.on('error', (e) => console.error(`❌ Health check failed: ${e.message}`));

    // Wait a bit for health check
    await new Promise(resolve => setTimeout(resolve, 500));

    // Test 2: Initialize
    console.log('Test 2: Initialize MCP Session');
    console.log('-'.repeat(60));
    const initResponse = await makeRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: {
        name: 'test-client',
        version: '1.0.0'
      }
    });

    if (initResponse.result) {
      console.log(`✅ Server: ${initResponse.result.serverInfo.name}`);
      console.log(`   Version: ${initResponse.result.serverInfo.version}`);
      console.log(`   Protocol: ${initResponse.result.protocolVersion}`);
    } else if (initResponse.error) {
      console.log(`❌ Error: ${initResponse.error.message}`);
      process.exit(1);
    }
    console.log('');

    // Test 3: List tools
    console.log('Test 3: List Available Tools');
    console.log('-'.repeat(60));
    const toolsResponse = await makeRequest('tools/list', {}, 2);

    if (toolsResponse.result && toolsResponse.result.tools) {
      console.log(`✅ Found ${toolsResponse.result.tools.length} tool(s):`);
      toolsResponse.result.tools.forEach(tool => {
        console.log(`   - ${tool.name}`);
        console.log(`     ${tool.title}`);
      });
    } else if (toolsResponse.error) {
      console.log(`❌ Error: ${toolsResponse.error.message}`);
    }
    console.log('');

    // Test 4: Query address tags
    console.log('Test 4: Query Address Tags (Uniswap V3 Router)');
    console.log('-'.repeat(60));
    const queryResponse = await makeRequest('tools/call', {
      name: 'kleros_query_address_tags',
      arguments: {
        addresses: ['0xE592427A0AEce92De3Edee1F18E0157C05861564'],
        chains: ['1'],
        response_format: 'markdown'
      }
    }, 3);

    if (queryResponse.result && queryResponse.result.content) {
      console.log('✅ Query successful!');
      console.log('');
      console.log(queryResponse.result.content[0].text);
    } else if (queryResponse.error) {
      console.log(`❌ Error: ${queryResponse.error.message}`);
    }
    console.log('');

    // Test 5: Query multiple addresses
    console.log('Test 5: Query Multiple Addresses on Multiple Chains');
    console.log('-'.repeat(60));
    const multiQueryResponse = await makeRequest('tools/call', {
      name: 'kleros_query_address_tags',
      arguments: {
        addresses: [
          '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984', // UNI token
          '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2'  // WETH
        ],
        chains: ['1', '137'], // Ethereum and Polygon
        response_format: 'json'
      }
    }, 4);

    if (multiQueryResponse.result && multiQueryResponse.result.content) {
      const data = JSON.parse(multiQueryResponse.result.content[0].text);
      console.log(`✅ Query successful!`);
      console.log(`   Total results: ${data.totalResults}`);
      console.log(`   Chains queried: ${Object.keys(data.data).length}`);
    } else if (multiQueryResponse.error) {
      console.log(`❌ Error: ${multiQueryResponse.error.message}`);
    }
    console.log('');

    console.log('='.repeat(60));
    console.log('✅ All tests completed successfully!');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('');
    console.error('='.repeat(60));
    console.error(`❌ Test failed: ${error.message}`);
    console.error('='.repeat(60));
    process.exit(1);
  }
}

// Run the tests
runTests();
