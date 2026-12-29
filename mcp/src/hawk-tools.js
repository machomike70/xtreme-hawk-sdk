import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const PUBLIC_SITE_BASE = "https://hawk.xtremerippleprotocol.online";
const HEX64_RE = /^[0-9A-Fa-f]{64}$/;
const XRPL_ADDR_RE = /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/;

/**
 * Create a configured XTREME NFT Hawk McpServer instance.
 * @param {object} opts
 * @param {string} opts.publicApiBase - Base URL for /v1/* endpoints (e.g. http://nft-hawk-public-api:8094 or https://hawk.xtremerippleprotocol.online)
 * @param {string} [opts.internalApiBase] - Base URL for /api/hot (defaults to publicApiBase)
 * @param {string} [opts.apiKey] - Optional Hawk API key (hawk_live_...)
 * @param {string} [opts.forwardedFor] - Optional X-Forwarded-For IP to preserve per-client rate limiting
 * @param {string} [opts.version] - Server version string
 */
export function createHawkMcpServer(opts = {}) {
  const publicApiBase = (opts.publicApiBase || PUBLIC_SITE_BASE).replace(/\/+$/, "");
  const internalApiBase = (opts.internalApiBase || publicApiBase).replace(/\/+$/, "");
  const apiKey = (opts.apiKey || "").trim();
  const forwardedFor = (opts.forwardedFor || "").trim();
  const version = opts.version || "1.0.0";

  const server = new McpServer(
    {
      name: "xtreme-hawk-mcp",
      version,
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  async function apiGet(base, path, params = {}) {
    const url = new URL(path, base + "/");
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") {
        url.searchParams.set(k, String(v));
      }
    }
    const headers = {
      Accept: "application/json",
      "User-Agent": `xtreme-hawk-mcp/${version}`,
    };
    if (apiKey) {
      headers["Authorization"] = `Bearer ${apiKey}`;
      headers["X-API-Key"] = apiKey;
    }
    if (forwardedFor) {
      headers["X-Forwarded-For"] = forwardedFor;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(url.toString(), {
        method: "GET",
        headers,
        signal: controller.signal,
      });
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        data = { raw: text.slice(0, 1000) };
      }
      if (!res.ok) {
        const detail = (data && (data.detail || data.error)) || `HTTP ${res.status}`;
        const err = new Error(`Hawk API error (${res.status}): ${detail}`);
        err.status = res.status;
        throw err;
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  function okResult(payload) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(payload, null, 2),
        },
      ],
    };
  }

  function errResult(message) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: String(message),
        },
      ],
    };
  }

  // 1. get_collections
  server.tool(
    "get_collections",
    "Search or list top XRPL NFT collections with live floor prices, listing counts, issuer, taxon, and in-house Hawk collection links. Powered by XTREME NFT Hawk API.",
    {
      query: z.string().max(80).optional().describe("Optional case-insensitive filter on collection name, slug, or issuer address"),
      limit: z.number().int().min(1).max(100).optional().describe("Maximum collections to return (1-100, default 25)"),
    },
    async ({ query, limit }) => {
      try {
        const fetchLimit = query ? 100 : (limit || 25);
        const data = await apiGet(publicApiBase, "/v1/collections", { limit: fetchLimit });
        let colls = Array.isArray(data.collections) ? data.collections : [];
        if (query && query.trim()) {
          const q = query.trim().toLowerCase();
          colls = colls.filter((c) =>
            String(c.name || "").toLowerCase().includes(q) ||
            String(c.slug || "").toLowerCase().includes(q) ||
            String(c.issuer || "").toLowerCase().includes(q)
          );
        }
        colls = colls.slice(0, limit || 25).map((c) => ({
          ...c,
          hawk_url: `${PUBLIC_SITE_BASE}/trade/?issuer=${encodeURIComponent(c.issuer)}&taxon=${encodeURIComponent(c.taxon)}`,
        }));
        return okResult({
          ok: true,
          powered_by: "XTREME NFT Hawk API",
          tier: data.tier,
          data_mode: data.data_mode,
          count: colls.length,
          collections: colls,
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 2. get_collection
  server.tool(
    "get_collection",
    "Get floor price, listing count, and cheapest live for-sale NFTs for a specific XRPL collection by issuer and taxon.",
    {
      issuer: z.string().regex(XRPL_ADDR_RE, "Must be a valid XRPL r-address").describe("Collection issuer classic XRPL address (r...)"),
      taxon: z.number().int().min(0).describe("Collection NFTokenTaxon integer"),
      limit: z.number().int().min(1).max(200).optional().describe("Maximum listings to return (1-200, default 25)"),
    },
    async ({ issuer, taxon, limit }) => {
      try {
        const data = await apiGet(
          publicApiBase,
          `/v1/collections/${encodeURIComponent(issuer)}/${taxon}`,
          { limit: limit || 25 }
        );
        return okResult({
          ...data,
          powered_by: "XTREME NFT Hawk API",
          hawk_collection_url: `${PUBLIC_SITE_BASE}/trade/?issuer=${encodeURIComponent(issuer)}&taxon=${taxon}`,
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 3. get_nft
  server.tool(
    "get_nft",
    "Get full details for a specific XRPL NFT by 64-character hex NFTokenID, including metadata, active offers, stolen check, and in-house Hawk buy link.",
    {
      nft_id: z.string().regex(HEX64_RE, "Must be a 64-character hex NFTokenID").describe("64-character hex XRPL NFTokenID"),
    },
    async ({ nft_id }) => {
      try {
        const id = nft_id.trim().toUpperCase();
        const data = await apiGet(publicApiBase, `/v1/nft/${id}`);
        return okResult({
          ...data,
          powered_by: "XTREME NFT Hawk API",
          hawk_buy_url: `${PUBLIC_SITE_BASE}/trade/?nft=${id}`,
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 4. get_forsale
  server.tool(
    "get_forsale",
    "Search live XRPL NFT for-sale listings with optional filters for issuer, taxon, min/max XRP price, and stolen filtering.",
    {
      issuer: z.string().max(64).optional().describe("Filter by collection issuer address (r...)"),
      taxon: z.number().int().min(0).optional().describe("Filter by collection taxon"),
      min_xrp: z.number().min(0).optional().describe("Minimum price in XRP"),
      max_xrp: z.number().min(0).optional().describe("Maximum price in XRP"),
      hide_stolen: z.boolean().optional().describe("Hide flagged stolen NFTs (default true)"),
      limit: z.number().int().min(1).max(200).optional().describe("Max listings to return (1-200, default 25)"),
      offset: z.number().int().min(0).max(5000).optional().describe("Pagination offset (default 0)"),
    },
    async ({ issuer, taxon, min_xrp, max_xrp, hide_stolen, limit, offset }) => {
      try {
        const data = await apiGet(publicApiBase, "/v1/forsale", {
          issuer,
          taxon,
          min_xrp,
          max_xrp,
          hide_stolen: hide_stolen === undefined ? true : hide_stolen,
          limit: limit || 25,
          offset: offset || 0,
        });
        const offers = (Array.isArray(data.offers) ? data.offers : []).map((o) => ({
          ...o,
          hawk_buy_url: o.nft_id ? `${PUBLIC_SITE_BASE}/trade/?nft=${String(o.nft_id).toUpperCase()}` : undefined,
        }));
        return okResult({
          ...data,
          powered_by: "XTREME NFT Hawk API",
          offers,
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 5. get_hot_list
  server.tool(
    "get_hot_list",
    "Get the 24-hour trending / hot XRPL NFT collections ranked by live volume, sales, mints, and listings, with in-house Hawk links.",
    {
      limit: z.number().int().min(1).max(50).optional().describe("Number of hot collections to return (1-50, default 20)"),
    },
    async ({ limit }) => {
      try {
        const data = await apiGet(internalApiBase, "/api/hot");
        const colls = (Array.isArray(data.collections) ? data.collections : [])
          .slice(0, limit || 20)
          .map((c) => ({
            ...c,
            hawk_url: `${PUBLIC_SITE_BASE}/trade/?issuer=${encodeURIComponent(c.issuer)}&taxon=${encodeURIComponent(c.taxon)}`,
          }));
        return okResult({
          ok: true,
          powered_by: "XTREME NFT Hawk API",
          window_h: data.window_h || 24,
          updated: data.updated,
          events_in_window: data.events_in_window,
          count: colls.length,
          collections: colls,
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 6. get_tokens
  server.tool(
    "get_tokens",
    "List tracked XRPL tokens (including $BWTZ and $BTCK) with live XRP/USD prices, market cap, supply, and AMM pool data.",
    {},
    async () => {
      try {
        const data = await apiGet(publicApiBase, "/v1/tokens");
        return okResult({
          ...data,
          powered_by: "XTREME NFT Hawk API",
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 7. get_token
  server.tool(
    "get_token",
    "Get live price, market cap, supply, holders, and AMM pool data for any XRPL token by issuer and currency.",
    {
      issuer: z.string().regex(XRPL_ADDR_RE, "Must be a valid XRPL r-address").describe("Token issuer classic XRPL address (r...)"),
      currency: z.string().min(1).max(40).describe("Currency code (3-char ASCII, 40-char hex, or symbol e.g. $BWTZ or BTCK)"),
    },
    async ({ issuer, currency }) => {
      try {
        const data = await apiGet(
          publicApiBase,
          `/v1/tokens/${encodeURIComponent(issuer)}/${encodeURIComponent(currency)}`
        );
        return okResult({
          ...data,
          powered_by: "XTREME NFT Hawk API",
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 8. get_token_history
  server.tool(
    "get_token_history",
    "Get OHLCV / price history for an XRPL token by issuer and currency.",
    {
      issuer: z.string().regex(XRPL_ADDR_RE, "Must be a valid XRPL r-address").describe("Token issuer classic XRPL address (r...)"),
      currency: z.string().min(1).max(40).describe("Currency code (3-char ASCII, 40-char hex, or symbol)"),
      interval: z.enum(["5m", "15m", "1h", "4h", "1d"]).optional().describe("Candle interval (default 1h)"),
      limit: z.number().int().min(1).max(500).optional().describe("Max data points (1-500, default 48)"),
    },
    async ({ issuer, currency, interval, limit }) => {
      try {
        const data = await apiGet(
          publicApiBase,
          `/v1/tokens/${encodeURIComponent(issuer)}/${encodeURIComponent(currency)}/history`,
          { interval: interval || "1h", limit: limit || 48 }
        );
        return okResult({
          ...data,
          powered_by: "XTREME NFT Hawk API",
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 9. check_stolen
  server.tool(
    "check_stolen",
    "Check whether an XRPL NFT (and optional seller wallet) is flagged on the XTREME Hawk stolen-NFT / scam blocklist.",
    {
      nft_id: z.string().regex(HEX64_RE, "Must be a 64-character hex NFTokenID").describe("64-character hex XRPL NFTokenID"),
      wallet: z.string().regex(XRPL_ADDR_RE, "Must be a valid XRPL r-address").optional().describe("Optional wallet address to check alongside the NFT"),
    },
    async ({ nft_id, wallet }) => {
      try {
        const id = nft_id.trim().toUpperCase();
        const data = await apiGet(publicApiBase, `/v1/stolen/${id}`, { wallet });
        return okResult({
          ...data,
          powered_by: "XTREME NFT Hawk API",
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 10. get_events
  server.tool(
    "get_events",
    "Get recent real-time XRPL NFT ledger events (offer_created, sale, offer_cancelled, floor_change, stolen_flag).",
    {
      from_ledger: z.number().int().min(0).optional().describe("Return events at or after this XRPL ledger index"),
      types: z.string().max(200).optional().describe("Comma-separated event types filter, e.g. sale,offer_created,floor_change"),
      limit: z.number().int().min(1).max(500).optional().describe("Max events to return (1-500, default 25)"),
    },
    async ({ from_ledger, types, limit }) => {
      try {
        const data = await apiGet(publicApiBase, "/v1/events", {
          from_ledger: from_ledger || 0,
          types,
          limit: limit || 25,
        });
        return okResult({
          ...data,
          powered_by: "XTREME NFT Hawk API",
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 11. get_wallet_nfts
  server.tool(
    "get_wallet_nfts",
    "Get paginated NFTs held by an XRPL wallet address, sourced from XTREME Hawk's own XRPL node with cached art and collection metadata.",
    {
      account: z.string().regex(XRPL_ADDR_RE, "Must be a valid XRPL r-address").describe("XRPL wallet classic address (r...)"),
      page: z.number().int().min(1).optional().describe("Page number (1-based, default 1)"),
      per_page: z.number().int().min(1).max(200).optional().describe("Items per page (1-200, default 50)"),
      q: z.string().max(80).optional().describe("Optional filter by NFT ID, issuer, or collection name"),
    },
    async ({ account, page, per_page, q }) => {
      try {
        const data = await apiGet(
          publicApiBase,
          `/v1/wallets/${encodeURIComponent(account)}/nfts`,
          { page: page || 1, per_page: per_page || 50, q }
        );
        return okResult({
          ...data,
          powered_by: "XTREME NFT Hawk API",
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  // 12. get_buy_link
  server.tool(
    "get_buy_link",
    "Generate an in-house XTREME NFT Hawk checkout link for buying an XRPL NFT through Hawk's broker (1% XTREME fee, signed in the buyer's Xaman wallet). Never signs or holds keys, blocks flagged stolen NFTs, and never links to external marketplaces.",
    {
      nft_id: z.string().regex(HEX64_RE, "Must be a 64-character hex NFTokenID").describe("64-character hex XRPL NFTokenID to buy"),
    },
    async ({ nft_id }) => {
      try {
        const id = nft_id.trim().toUpperCase();
        const [stolen, nft] = await Promise.all([
          apiGet(publicApiBase, `/v1/stolen/${id}`).catch(() => ({ stolen: false })),
          apiGet(publicApiBase, `/v1/nft/${id}`).catch(() => null),
        ]);

        if (stolen && (stolen.stolen === true || stolen.flagged === true)) {
          return okResult({
            ok: false,
            blocked: true,
            nft_id: id,
            reason: "This NFT is flagged on the XTREME Hawk stolen-NFT blocklist. Buy link withheld for buyer protection.",
            stolen_check: stolen,
            powered_by: "XTREME NFT Hawk API",
          });
        }

        const buyUrl = `${PUBLIC_SITE_BASE}/trade/?nft=${id}`;
        const offers = (nft && Array.isArray(nft.offers)) ? nft.offers : [];
        const lowest = offers.length > 0 ? offers[0] : null;

        return okResult({
          ok: true,
          nft_id: id,
          buy_url: buyUrl,
          checkout_type: "in-house-hawk-broker",
          fee_pct: 1.0,
          custody_note: "Non-custodial: buyer signs directly in Xaman on hawk.xtremerippleprotocol.online. MCP never holds keys or signs transactions.",
          lowest_offer_xrp: lowest && lowest.xrp !== undefined ? lowest.xrp : (nft && nft.price_xrp !== undefined ? nft.price_xrp : null),
          offer_count: offers.length,
          issuer: nft && nft.issuer ? nft.issuer : null,
          taxon: nft && nft.taxon !== undefined ? nft.taxon : null,
          collection_url: (nft && nft.issuer && nft.taxon !== undefined)
            ? `${PUBLIC_SITE_BASE}/trade/?issuer=${encodeURIComponent(nft.issuer)}&taxon=${encodeURIComponent(nft.taxon)}`
            : null,
          powered_by: "XTREME NFT Hawk API",
        });
      } catch (err) {
        return errResult(err.message);
      }
    }
  );

  return server;
}
