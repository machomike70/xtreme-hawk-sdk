# XTREME Hawk SDK

Official JavaScript / TypeScript and Python SDKs for **NFT Hawk**, the XTREME Ripple Protocol API for XRP Ledger NFT and token data. Use it to read NFT listings and collection floors, check stolen-NFT flags, get token info and price history, and receive real-time market events.

Base URL: `https://hawk.xtremerippleprotocol.online/v1`

## Links

- [API documentation and token endpoints](https://hawk.xtremerippleprotocol.online/developers/#token-endpoints)
- [Developers page](https://hawk.xtremerippleprotocol.online/developers/#sdks)
- [JavaScript SDK on npm](https://www.npmjs.com/package/@xtreme1/hawk-sdk)
- [Python SDK on PyPI](https://pypi.org/project/xtreme-hawk-sdk/)
- [API status](https://hawk.xtremerippleprotocol.online/status/)
- [Report an issue](https://github.com/machomike70/xtreme-hawk-sdk/issues)

## Install

JavaScript / TypeScript (Node.js 22 or newer):

```bash
npm install @xtreme1/hawk-sdk
```

Python (3.10 or newer):

```bash
pip install xtreme-hawk-sdk
```

## Quickstarts

The REST examples work without a key (15 requests per minute). Get a free API key on the [developers page](https://hawk.xtremerippleprotocol.online/developers/#signup-form) and set `HAWK_API_KEY` in your server environment for higher rate limits.

### JavaScript

Save as `quickstart.mjs` and run `node quickstart.mjs`.

```javascript
// quickstart.mjs — run with Node.js 22 or newer
import { HawkClient } from "@xtreme1/hawk-sdk";

console.log("Powered by XTREME Hawk · XTREME Ripple Protocol");

// Optional: set HAWK_API_KEY for higher rate limits.
const hawk = new HawkClient({ apiKey: process.env.HAWK_API_KEY || "" });

const collections = [
  // Bear Witness (BWTZ)
  { name: "Bear Witness (BWTZ)", issuer: "r9637RuQhx7GVx6xYmtgEyaR4V31xxnvAY", taxon: 589 },
  // BTCK
  { name: "BTCK", issuer: "rJ48y5UohE6aiHhJxynSrcWg1LcTSVo5Ex", taxon: 589 },
];

for (const c of collections) {
  const data = await hawk.getCollection(c.issuer, c.taxon, 5);
  console.log(`${c.name}: ${data.listings} listings, floor ${data.floor_xrp ?? "none"} XRP`);
  for (const offer of data.offers) {
    console.log(offer.nft_id, offer.xrp, "XRP");
  }
}
```

### Python

Save as `quickstart.py` and run `python3 quickstart.py`.

```python
# quickstart.py
import os
from hawk_sdk import HawkClient

print("Powered by XTREME Hawk · XTREME Ripple Protocol")

# Optional: set HAWK_API_KEY for higher rate limits.
hawk = HawkClient(api_key=os.environ.get("HAWK_API_KEY", ""))

collections = [
    # Bear Witness (BWTZ)
    ("Bear Witness (BWTZ)", "r9637RuQhx7GVx6xYmtgEyaR4V31xxnvAY", 589),
    # BTCK
    ("BTCK", "rJ48y5UohE6aiHhJxynSrcWg1LcTSVo5Ex", 589),
]

for name, issuer, taxon in collections:
    data = hawk.get_collection(issuer, taxon, limit=5)
    floor = data["floor_xrp"]
    floor_text = "none" if floor is None else f"{floor} XRP"
    print(f'{name}: {data["listings"]} listings, floor {floor_text}')
    for offer in data["offers"]:
        print(offer["nft_id"], offer["xrp"], "XRP")
```

## More examples

| Example | JavaScript | Python |
| --- | --- | --- |
| Collection floors and listings | [quickstart.mjs](examples/js/quickstart.mjs) | [quickstart.py](examples/python/quickstart.py) |
| Token info and price history | [tokens.mjs](examples/js/tokens.mjs) | [tokens.py](examples/python/tokens.py) |
| Live WebSocket stream (Builder and Pro) | [stream.mjs](examples/js/stream.mjs) | [stream.py](examples/python/stream.py) |

## Token endpoints

Works for any XRPL issued token. Accepts either a 3-character currency code or a 40-character hex currency. Uses the same authentication, rate limits, and 15-second Redis cache (live for Builder and Pro).

| Endpoint | Description | JavaScript | Python |
| --- | --- | --- | --- |
| `GET /v1/tokens` | Tracked XRPL tokens summary ($BWTZ default chart token, $BTCK) | `getTokens()` | `get_tokens()` |
| `GET /v1/tokens/{issuer}/{currency}` | Live supply, AMM/DEX price (XRP & USD), AMM pool liquidity, trustlines & holders, and issuer black-hole status | `getToken(issuer, currency)` | `get_token(issuer, currency)` |
| `GET /v1/tokens/{issuer}/{currency}/history?interval=1h&limit=168` | OHLC price candles and points. Intervals: `1m`, `5m`, `15m`, `1h`, `4h`, `1d` | `getTokenHistory(issuer, currency, options)` | `get_token_history(issuer, currency, ...)` |

| Token | Issuer | Currency |
| --- | --- | --- |
| $BWTZ | `rrpQUEKXBBtRtxFNCGev1PTJ8FQn51GMHS` | `244257545A000000000000000000000000000000` |
| $BTCK | `rUWehZhgLx8DTRSP1tQfmHUUjGysLRgxw3` | `244254434B000000000000000000000000000000` |

## Rate limits

Send your API key as an `Authorization: Bearer <key>` header, or pass it to the SDK. Keep API keys in your server environment.

| Tier | Price | Requests per minute | Requests per day | Access |
| --- | --- | --- | --- | --- |
| Anonymous | $0 | 15 | — | REST |
| Free | $0 / forever | 60 | 10,000 | REST with 15-second cache; attribution required |
| Builder | $29 / 30 days | 500 | 250,000 | Live REST, real-time WebSocket (up to 2 sockets), 30-second replay buffer and `/v1/events` |
| Pro / Sniper | $99 / 30 days | 1,500 | 1,000,000 | Priority real-time WebSocket (up to 5 sockets), signed HTTPS webhooks, live REST and bulk collection snapshots |

REST credit packs are available for extra daily usage. See the [developers page](https://hawk.xtremerippleprotocol.online/developers/) for current plans.

## Attribution badge

Free-tier apps must show this badge in their footer.

```html
<a href="https://hawk.xtremerippleprotocol.online/" style="display:inline-block;max-width:100%;box-sizing:border-box;padding:5px 10px;border:1px solid rgba(47,216,255,0.35);border-radius:999px;background:#12141A;color:#DCE6F5;font:600 11px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;text-align:center;text-decoration:none;">Powered by XTREME Hawk · XTREME Ripple Protocol</a>
```


## Use Hawk in your AI agent (MCP)

Connect Claude Desktop, Cursor, or any Model Context Protocol (MCP) client directly to live XRPL NFT floors, for-sale listings, 24h hot lists, XRPL token prices & history, stolen-NFT checks, wallet NFTs, and in-house Hawk checkout links (1% broker fee, non-custodial Xaman signing — never holds keys or links to external marketplaces).

- **Remote Streamable HTTP endpoint:** `https://hawk.xtremerippleprotocol.online/mcp`
- **Stdio npm package:** `@xtreme1/hawk-mcp` (source in [`mcp/`](mcp/))
- **Tools (12):** `get_collections`, `get_collection`, `get_nft`, `get_forsale`, `get_hot_list`, `get_tokens`, `get_token`, `get_token_history`, `check_stolen`, `get_events`, `get_wallet_nfts`, `get_buy_link`

### Cursor / Remote Streamable HTTP (no install)

```json
{
  "mcpServers": {
    "xtreme-hawk": {
      "url": "https://hawk.xtremerippleprotocol.online/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_OPTIONAL_HAWK_API_KEY"
      }
    }
  }
}
```

### Claude Desktop (stdio via `npx`)

```json
{
  "mcpServers": {
    "xtreme-hawk": {
      "command": "npx",
      "args": ["-y", "@xtreme1/hawk-mcp"],
      "env": {
        "HAWK_API_KEY": "YOUR_OPTIONAL_HAWK_API_KEY"
      }
    }
  }
}
```

Read tools work free (rate-limited). Passing an API key from the [developers page](https://hawk.xtremerippleprotocol.online/developers/) unlocks higher rate limits and live uncached REST responses.

## License

[MIT](LICENSE)

---

Built by Micheal Mozley
