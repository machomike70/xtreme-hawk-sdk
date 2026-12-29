/**
 * @xtreme1/hawk-sdk — NFT Hawk Public API v1 (REST + Token Info & Charts + Paid WebSocket + 1% Broker Buy)
 * Zero external dependencies (uses native fetch & WebSocket in Node 22+ / browsers).
 */
export class HawkClient {
  constructor({ apiKey = "", baseUrl = "https://hawk.xtremerippleprotocol.online" } = {}) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  _headers(extra = {}) {
    const h = { Accept: "application/json", ...extra };
    if (this.apiKey) h.Authorization = `Bearer ${this.apiKey}`;
    return h;
  }

  async _req(method, path, body = undefined) {
    const opts = { method, headers: this._headers(body ? { "Content-Type": "application/json" } : {}) };
    if (body !== undefined) opts.body = JSON.stringify(body);
    const res = await fetch(`${this.baseUrl}${path}`, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.detail || data.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.body = data;
      throw err;
    }
    return data;
  }

  getStatus() { return this._req("GET", "/v1/status"); }
  getPlans() { return this._req("GET", "/v1/billing/plans"); }
  getMe() { return this._req("GET", "/v1/keys/me"); }
  rotateKey() { return this._req("POST", "/v1/keys/rotate", {}); }
  revokeKey() { return this._req("POST", "/v1/keys/revoke", {}); }

  getForSale(params = {}) {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
    return this._req("GET", `/v1/forsale${qs.toString() ? "?" + qs : ""}`);
  }

  getCollections(limit = 50) {
    return this._req("GET", `/v1/collections?limit=${encodeURIComponent(limit)}`);
  }

  getCollection(issuer, taxon, limit = 50) {
    return this._req("GET", `/v1/collections/${encodeURIComponent(issuer)}/${encodeURIComponent(taxon)}?limit=${encodeURIComponent(limit)}`);
  }

  getTokens() {
    return this._req("GET", "/v1/tokens");
  }

  getToken(issuer, currency) {
    return this._req("GET", `/v1/tokens/${encodeURIComponent(issuer)}/${encodeURIComponent(currency)}`);
  }

  getTokenHistory(issuer, currency, { interval = "1h", limit = 168, fromTs, toTs } = {}) {
    const qs = new URLSearchParams({ interval: String(interval), limit: String(limit) });
    if (fromTs !== undefined && fromTs !== null) qs.set("from_ts", String(fromTs));
    if (toTs !== undefined && toTs !== null) qs.set("to_ts", String(toTs));
    return this._req("GET", `/v1/tokens/${encodeURIComponent(issuer)}/${encodeURIComponent(currency)}/history?${qs}`);
  }

  getNft(nftId) {
    return this._req("GET", `/v1/nft/${encodeURIComponent(nftId)}`);
  }

  /** NFTs held by a wallet, 100 per page (perPage max 200). Own XRPL node first, cached art and collection names. */
  getWalletNfts(account, { page = 1, perPage = 100, q = "" } = {}) {
    const qs = new URLSearchParams({ page: String(page), per_page: String(perPage) });
    if (q) qs.set("q", q);
    return this._req("GET", `/v1/wallets/${encodeURIComponent(account)}/nfts?${qs}`);
  }

  checkStolen(nftId, wallet = "") {
    const qs = wallet ? `?wallet=${encodeURIComponent(wallet)}` : "";
    return this._req("GET", `/v1/stolen/${encodeURIComponent(nftId)}${qs}`);
  }

  getEvents({ fromLedger = 0, types = [], limit = 100 } = {}) {
    const qs = new URLSearchParams({ from_ledger: String(fromLedger), limit: String(limit) });
    if (types.length) qs.set("types", types.join(","));
    return this._req("GET", `/v1/events?${qs}`);
  }

  /** In-house 1% NFTokenBrokerFee buy flow via Hawk /v1/buy (no external marketplace links). */
  buy(nftId, offerIndex = undefined) {
    const body = { nft_id: nftId };
    if (offerIndex) body.offer_index = offerIndex;
    return this._req("POST", "/v1/buy", body);
  }

  /**
   * Real-time WebSocket stream (Builder & Pro tiers) with auto-reconnect, pong replies, and from_ledger catch-up.
   */
  connectStream({ types = [], fromLedger = 0, onEvent, onOpen, onClose, onError, reconnect = true } = {}) {
    if (!this.apiKey) throw new Error("Builder or Pro API key required for WebSocket stream");
    let stopped = false;
    let lastLedger = fromLedger;
    let ws = null;
    let timer = null;

    const open = () => {
      if (stopped) return;
      const wsBase = this.baseUrl.replace(/^http/, "ws");
      const qs = new URLSearchParams({ api_key: this.apiKey });
      if (types.length) qs.set("types", types.join(","));
      if (lastLedger > 0) qs.set("from_ledger", String(lastLedger));
      else qs.set("replay", "1");

      ws = new WebSocket(`${wsBase}/v1/ws?${qs}`);
      ws.onopen = () => onOpen && onOpen();
      ws.onerror = (e) => onError && onError(e);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === "ping") {
            ws.send(JSON.stringify({ type: "pong", ts: Date.now() }));
            return;
          }
          if (msg.ledger_index && msg.ledger_index > lastLedger) {
            lastLedger = msg.ledger_index;
          }
          if (onEvent) onEvent(msg);
        } catch {}
      };
      ws.onclose = (evt) => {
        if (onClose) onClose(evt);
        if (!stopped && reconnect && evt.code !== 4401 && evt.code !== 4403) {
          timer = setTimeout(open, 2000);
        }
      };
    };

    open();
    return {
      close() {
        stopped = true;
        if (timer) clearTimeout(timer);
        if (ws) ws.close();
      },
    };
  }
}
