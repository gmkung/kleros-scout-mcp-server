/**
 * Type definitions for Kleros Scout API
 */

// Response format enum
export enum ResponseFormat {
  JSON = "json",
  MARKDOWN = "markdown"
}

// Token attributes structure
export interface TokenAttributes {
  logo_url: string;
  token_symbol: string;
  token_name: string;
  decimals: number;
}

// Address tag structure returned by the API
export interface AddressTag {
  chain_id: string;
  project_name: string;
  name_tag: string;
  public_note: string;
  website_link: string;
  verified_domains: string[];
  token_attributes: TokenAttributes | null;
  data_origin_link: string;
}

// API request structure
export interface AddressTagsRequest {
  chains: string[];
  addresses: string[];
}

// Address mapping in API response
export type AddressMapping = Record<string, AddressTag[]>;

// API response structure
export interface AddressTagsResponse {
  addresses: AddressMapping[];
}

// Tool input parameters
export interface QueryAddressTagsInput {
  addresses: string[];
  chains: string[];
  response_format?: ResponseFormat;
}
