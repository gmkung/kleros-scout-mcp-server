import { QueryAddressTagsInputSchema, QueryAddressTagsInput } from "../schemas/address-tags.js";
import { klerosApiClient } from "../services/kleros-api.js";
import { formatResponse } from "../services/formatter.js";
import { ResponseFormat } from "../types.js";

/**
 * Tool configuration for querying Kleros address tags
 */
export const queryAddressTagsToolConfig = {
  title: "Query Kleros Address Tags",
  description: `Query address tags from Kleros Scout API for multiple addresses across multiple EVM chains.

Kleros Scout is a community-curated registry of address tags that helps identify the trustworthiness and purpose of blockchain addresses. This tool queries the decentralized Kleros Scout API to retrieve verified tags, project names, and metadata for Ethereum addresses across multiple chains.

Args:
  - addresses (string[]): Array of Ethereum addresses to query (1-100 addresses). Must be valid Ethereum addresses in format 0x followed by 40 hexadecimal characters
  - chains (string[]): Array of EVM chain IDs to query (1-20 chains). Common chain IDs:
    * "1" - Ethereum Mainnet
    * "100" - Gnosis Chain
    * "137" - Polygon
    * "42161" - Arbitrum One
    * "10" - Optimism
    * "56" - Binance Smart Chain
    * "43114" - Avalanche C-Chain
    * "250" - Fantom
    * "324" - zkSync Era
    * "534352" - Scroll
    * "59144" - Linea
  - response_format ('markdown' | 'json'): Output format (default: 'markdown')
    * 'markdown' - Human-readable formatted text with headers and structure
    * 'json' - Machine-readable structured data

Returns:
  For JSON format: Structured data with schema:
  {
    "totalTags": number,           // Total number of tags found
    "timestamp": string,           // Query timestamp in ISO format
    "data": {
      "<chainId>": {               // Results organized by chain ID
        "<address>": [             // Array of tags for this address
          {
            "chain_id": string,       // Chain ID
            "project_name": string,   // Project name
            "name_tag": string,       // Tag name
            "public_note": string,    // Description
            "website_link": string,   // Website URL
            "verified_domains": string[], // Verified domains
            "token_attributes": {     // Token info (if applicable)
              "token_symbol": string,
              "token_name": string,
              "decimals": number,
              "logo_url": string
            } | null,
            "data_origin_link": string  // Kleros Scout link
          }
        ]
      }
    }
  }

  For Markdown format: Human-readable text organized by address and chain with formatted sections.

Examples:
  - Use when: "Check if this address 0xabc... is tagged on Ethereum and Polygon" 
    -> params: { addresses: ["0xabc..."], chains: ["1", "137"] }
  
  - Use when: "Look up tags for multiple DeFi protocol addresses on Ethereum"
    -> params: { addresses: ["0x123...", "0x456...", "0x789..."], chains: ["1"] }
  
  - Use when: "Get all available information about this address across all major chains"
    -> params: { addresses: ["0xdef..."], chains: ["1", "100", "137", "42161", "10"] }

  - Don't use when: You need to submit or update address tags (this is read-only)
  - Don't use when: You need blockchain transaction data or balances (use a blockchain explorer API instead)

Error Handling:
  - Returns "Invalid Ethereum address format" if addresses don't match 0x[40 hex chars] pattern
  - Returns "Chain ID must be a numeric string" if chain IDs are not valid numbers
  - Returns "Rate limit exceeded" if too many requests made (429 status)
  - Returns "No address tags found" if query returns no results
  - Provides guidance on filtering if response is truncated due to size limits`,
  inputSchema: QueryAddressTagsInputSchema.shape,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true
  }
};

/**
 * Query address tags tool handler
 */
export async function queryAddressTags(params: QueryAddressTagsInput): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  try {
    // Query the API
    const response = await klerosApiClient.queryAddressTags(params.addresses, params.chains);

    // Format the response
    const formatted = formatResponse(response, params.response_format || ResponseFormat.MARKDOWN);

    return {
      content: [{
        type: "text" as const,
        text: formatted
      }]
    };
  } catch (error) {
    // Return error as part of the response (MCP best practice)
    return {
      isError: true,
      content: [{
        type: "text" as const,
        text: `Error querying Kleros address tags: ${error instanceof Error ? error.message : String(error)}`
      }]
    };
  }
}
