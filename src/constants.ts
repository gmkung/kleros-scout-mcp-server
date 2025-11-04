// API Configuration
export const API_BASE_URL = "https://scout-api.kleros.link";
export const ADDRESS_TAGS_ENDPOINT = "/api/address-tags";

// Response limits
export const CHARACTER_LIMIT = 25000;
export const DEFAULT_REQUEST_TIMEOUT = 30000; // 30 seconds

// Common chain IDs (EVM)
export const CHAIN_IDS = {
  ETHEREUM_MAINNET: "1",
  GNOSIS: "100",
  POLYGON: "137",
  ARBITRUM_ONE: "42161",
  OPTIMISM: "10",
  BSC: "56",
  AVALANCHE: "43114",
  FANTOM: "250",
  ZKSYNC: "324",
  SCROLL: "534352",
  LINEA: "59144"
} as const;

export const CHAIN_NAMES: Record<string, string> = {
  "1": "Ethereum Mainnet",
  "100": "Gnosis Chain",
  "137": "Polygon",
  "42161": "Arbitrum One",
  "10": "Optimism",
  "56": "Binance Smart Chain",
  "43114": "Avalanche C-Chain",
  "250": "Fantom",
  "324": "zkSync Era",
  "534352": "Scroll",
  "59144": "Linea"
};
