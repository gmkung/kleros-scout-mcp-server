import axios, { AxiosError } from "axios";
import { API_BASE_URL, ADDRESS_TAGS_ENDPOINT, DEFAULT_REQUEST_TIMEOUT } from "../constants.js";
import { AddressTagsRequest, AddressTagsResponse } from "../types.js";

/**
 * Kleros Scout API client for querying address tags
 */
export class KlerosApiClient {
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(baseUrl: string = API_BASE_URL, timeout: number = DEFAULT_REQUEST_TIMEOUT) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  /**
   * Query address tags from Kleros Scout API
   * 
   * @param addresses - Array of Ethereum addresses to query
   * @param chains - Array of chain IDs to query
   * @returns Promise with address tags data
   * @throws Error with descriptive message on failure
   */
  async queryAddressTags(addresses: string[], chains: string[]): Promise<AddressTagsResponse> {
    const url = `${this.baseUrl}${ADDRESS_TAGS_ENDPOINT}`;
    const requestBody: AddressTagsRequest = {
      chains,
      addresses
    };

    try {
      const response = await axios.post<AddressTagsResponse>(url, requestBody, {
        headers: {
          "Content-Type": "application/json"
        },
        timeout: this.timeout
      });

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return this.handleAxiosError(error);
      }
      throw new Error(`Unexpected error querying Kleros API: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Handle Axios errors with user-friendly messages
   */
  private handleAxiosError(error: AxiosError): never {
    if (error.response) {
      // Server responded with error status
      const status = error.response.status;
      const data = error.response.data;

      switch (status) {
        case 400:
          throw new Error(`Invalid request: ${JSON.stringify(data)}. Please check that addresses are valid Ethereum addresses and chain IDs are valid EVM chain IDs.`);
        case 404:
          throw new Error("Kleros Scout API endpoint not found. The API may have changed or be temporarily unavailable.");
        case 429:
          throw new Error("Rate limit exceeded. Please wait a moment before making another request.");
        case 500:
        case 502:
        case 503:
        case 504:
          throw new Error(`Kleros Scout API server error (${status}). The service may be temporarily unavailable. Please try again later.`);
        default:
          throw new Error(`Kleros Scout API error (${status}): ${JSON.stringify(data)}`);
      }
    } else if (error.request) {
      // Request made but no response received
      if (error.code === "ECONNABORTED") {
        throw new Error(`Request timeout: The Kleros Scout API did not respond within ${this.timeout / 1000} seconds. Please try again.`);
      }
      throw new Error("Unable to reach Kleros Scout API. Please check your network connection and try again.");
    } else {
      // Error setting up the request
      throw new Error(`Error setting up request: ${error.message}`);
    }
  }
}

// Singleton instance
export const klerosApiClient = new KlerosApiClient();
