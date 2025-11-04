import { AddressTagsResponse, ResponseFormat, AddressTag } from "../types.js";
import { CHARACTER_LIMIT, CHAIN_NAMES } from "../constants.js";

/**
 * Format address tags response as Markdown
 */
export function formatAsMarkdown(response: AddressTagsResponse): string {
  const lines: string[] = [];
  
  lines.push("# Kleros Address Tags Query Results");
  lines.push("");

  let totalTags = 0;
  const addressesData = response.addresses || [];

  // Count total tags
  for (const addressObj of addressesData) {
    for (const tags of Object.values(addressObj)) {
      totalTags += tags.length;
    }
  }

  lines.push(`**Total Tagged Addresses:** ${totalTags}`);
  lines.push(`**Query Time:** ${new Date().toISOString()}`);
  lines.push("");

  if (totalTags === 0) {
    lines.push("No address tags found for the specified addresses and chains.");
    return lines.join("\n");
  }

  // Process each address
  for (const addressObj of addressesData) {
    for (const [address, tags] of Object.entries(addressObj)) {
      if (tags.length === 0) {
        lines.push(`## ${address}`);
        lines.push("");
        lines.push("*No tags found for this address.*");
        lines.push("");
        continue;
      }

      lines.push(`## ${address}`);
      lines.push("");

      // Group by chain
      const tagsByChain = new Map<string, AddressTag[]>();
      for (const tag of tags) {
        const chainId = tag.chain_id;
        if (!tagsByChain.has(chainId)) {
          tagsByChain.set(chainId, []);
        }
        tagsByChain.get(chainId)!.push(tag);
      }

      for (const [chainId, chainTags] of tagsByChain) {
        const chainName = CHAIN_NAMES[chainId] || `Chain ${chainId}`;
        
        if (tagsByChain.size > 1) {
          lines.push(`### ${chainName} (Chain ID: ${chainId})`);
          lines.push("");
        }

        for (const tag of chainTags) {
          if (tag.project_name) {
            lines.push(`**Project:** ${tag.project_name}`);
          }

          if (tag.name_tag) {
            lines.push(`**Tag:** ${tag.name_tag}`);
          }

          if (tag.public_note) {
            lines.push(`**Description:** ${tag.public_note}`);
          }

          if (tag.website_link) {
            lines.push(`**Website:** ${tag.website_link}`);
          }

          if (tag.verified_domains && tag.verified_domains.length > 0) {
            lines.push(`**Verified Domains:** ${tag.verified_domains.join(", ")}`);
          }

          if (tag.token_attributes) {
            lines.push(`**Token Info:**`);
            lines.push(`  - Symbol: ${tag.token_attributes.token_symbol}`);
            lines.push(`  - Name: ${tag.token_attributes.token_name}`);
            lines.push(`  - Decimals: ${tag.token_attributes.decimals}`);
            if (tag.token_attributes.logo_url) {
              lines.push(`  - Logo: ${tag.token_attributes.logo_url}`);
            }
          }

          if (tag.data_origin_link) {
            lines.push(`**Kleros Scout Link:** ${tag.data_origin_link}`);
          }

          lines.push("");
        }
      }
    }
  }

  const result = lines.join("\n");

  // Check character limit and truncate if necessary
  if (result.length > CHARACTER_LIMIT) {
    const truncatedResult = result.substring(0, CHARACTER_LIMIT);
    return truncatedResult + `\n\n⚠️ **Response truncated** (exceeded ${CHARACTER_LIMIT} character limit). Consider querying fewer addresses or chains.`;
  }

  return result;
}

/**
 * Format address tags response as JSON
 */
export function formatAsJson(response: AddressTagsResponse): string {
  // Transform the response into a cleaner format
  const formattedData: Record<string, Record<string, AddressTag[]>> = {};
  let totalTags = 0;

  for (const addressObj of response.addresses || []) {
    for (const [address, tags] of Object.entries(addressObj)) {
      totalTags += tags.length;
      
      // Group by chain
      for (const tag of tags) {
        const chainId = tag.chain_id;
        if (!formattedData[chainId]) {
          formattedData[chainId] = {};
        }
        if (!formattedData[chainId][address]) {
          formattedData[chainId][address] = [];
        }
        formattedData[chainId][address].push(tag);
      }
    }
  }

  const formatted = {
    totalTags,
    timestamp: new Date().toISOString(),
    data: formattedData
  };

  const result = JSON.stringify(formatted, null, 2);

  // Check character limit and truncate if necessary
  if (result.length > CHARACTER_LIMIT) {
    // Try to include at least some results
    const truncatedData: Record<string, Record<string, AddressTag[]>> = {};
    let currentLength = 0;
    const baseStructure = JSON.stringify({
      totalTags: formatted.totalTags,
      timestamp: formatted.timestamp,
      data: {}
    }, null, 2);
    currentLength = baseStructure.length;

    for (const [chainId, addressData] of Object.entries(formatted.data)) {
      truncatedData[chainId] = {};
      for (const [address, tags] of Object.entries(addressData)) {
        const entryLength = JSON.stringify({ [address]: tags }, null, 2).length;
        if (currentLength + entryLength < CHARACTER_LIMIT - 200) {
          truncatedData[chainId][address] = tags;
          currentLength += entryLength;
        } else {
          break;
        }
      }
      if (currentLength >= CHARACTER_LIMIT - 200) break;
    }

    const truncatedResponse = {
      totalTags: formatted.totalTags,
      timestamp: formatted.timestamp,
      data: truncatedData,
      truncated: true,
      message: `Response truncated (exceeded ${CHARACTER_LIMIT} character limit). Consider querying fewer addresses or chains.`
    };

    return JSON.stringify(truncatedResponse, null, 2);
  }

  return result;
}

/**
 * Format response based on requested format
 */
export function formatResponse(response: AddressTagsResponse, format: ResponseFormat): string {
  if (format === ResponseFormat.JSON) {
    return formatAsJson(response);
  }
  return formatAsMarkdown(response);
}
