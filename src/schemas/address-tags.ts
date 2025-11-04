import { z } from "zod";
import { ResponseFormat } from "../types.js";

/**
 * Zod schemas for input validation
 */

// Ethereum address validation pattern
const ETH_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

// Validate Ethereum address format
export const EthAddressSchema = z
  .string()
  .regex(ETH_ADDRESS_PATTERN, "Invalid Ethereum address format. Must be 0x followed by 40 hexadecimal characters")
  .describe("Ethereum address in format 0x followed by 40 hex characters");

// Validate chain ID
export const ChainIdSchema = z
  .string()
  .regex(/^\d+$/, "Chain ID must be a numeric string")
  .describe("EVM chain ID as a string (e.g., '1' for Ethereum Mainnet, '100' for Gnosis)");

// Query address tags input schema
export const QueryAddressTagsInputSchema = z.object({
  addresses: z
    .array(EthAddressSchema)
    .min(1, "At least one address is required")
    .max(100, "Maximum 100 addresses per request")
    .describe("Array of Ethereum addresses to query (1-100 addresses)"),
  chains: z
    .array(ChainIdSchema)
    .min(1, "At least one chain ID is required")
    .max(20, "Maximum 20 chains per request")
    .describe("Array of EVM chain IDs to query (e.g., ['1', '100', '137'])"),
  response_format: z
    .nativeEnum(ResponseFormat)
    .default(ResponseFormat.MARKDOWN)
    .describe("Output format: 'markdown' for human-readable or 'json' for machine-readable")
}).strict();

// Type inference from Zod schema
export type QueryAddressTagsInput = z.infer<typeof QueryAddressTagsInputSchema>;
