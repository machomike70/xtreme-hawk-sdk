export interface HawkClientOptions {
  apiKey?: string;
  baseUrl?: string;
}

export type TokenHistoryInterval = "1m" | "5m" | "15m" | "1h" | "4h" | "1d";

export interface TokenHistoryOptions {
  interval?: TokenHistoryInterval;
  limit?: number;
  fromTs?: number;
  toTs?: number;
}

export interface StreamOptions {
  types?: Array<"offer_created" | "sale" | "offer_cancelled" | "floor_change" | "stolen_flag">;
  fromLedger?: number;
  onEvent?: (event: Record<string, unknown>) => void;
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (event: Event) => void;
  reconnect?: boolean;
}

export class HawkClient {
  constructor(options?: HawkClientOptions);
  getStatus(): Promise<Record<string, unknown>>;
  getPlans(): Promise<Record<string, unknown>>;
  getMe(): Promise<Record<string, unknown>>;
  rotateKey(): Promise<Record<string, unknown>>;
  revokeKey(): Promise<Record<string, unknown>>;
  getForSale(params?: { issuer?: string; taxon?: number; min_xrp?: number; max_xrp?: number; hide_stolen?: boolean; limit?: number; offset?: number }): Promise<Record<string, unknown>>;
  getCollections(limit?: number): Promise<Record<string, unknown>>;
  getCollection(issuer: string, taxon: number, limit?: number): Promise<Record<string, unknown>>;
  getTokens(): Promise<Record<string, unknown>>;
  getToken(issuer: string, currency: string): Promise<Record<string, unknown>>;
  getTokenHistory(issuer: string, currency: string, opts?: TokenHistoryOptions): Promise<Record<string, unknown>>;
  getNft(nftId: string): Promise<Record<string, unknown>>;
  getWalletNfts(account: string, opts?: { page?: number; perPage?: number; q?: string }): Promise<Record<string, unknown>>;
  checkStolen(nftId: string, wallet?: string): Promise<Record<string, unknown>>;
  getEvents(opts?: { fromLedger?: number; types?: string[]; limit?: number }): Promise<Record<string, unknown>>;
  buy(nftId: string, offerIndex?: string): Promise<Record<string, unknown>>;
  connectStream(opts?: StreamOptions): { close(): void };
}
