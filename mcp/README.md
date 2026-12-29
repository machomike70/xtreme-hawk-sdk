# @xtreme1/hawk-mcp

Official **Model Context Protocol (MCP)** server for **XTREME NFT Hawk** — connect Claude Desktop, Cursor, or any MCP-compatible AI agent directly to live XRPL NFT floors, for-sale listings, 24h hot lists, XRPL token prices/history, stolen-NFT checks, wallet NFTs, and in-house Hawk checkout links.

- **Remote Streamable HTTP MCP endpoint:** `https://hawk.xtremerippleprotocol.online/mcp`
- **Stdio package (npx):** `npx -y @xtreme1/hawk-mcp`
- **Developer Portal & API Keys:** https://hawk.xtremerippleprotocol.online/developers/
- **Powered by:** XTREME NFT Hawk API (XTREME Ripple Protocol LLC)

## Tools

| Tool | Description |
| --- | --- |
| `get_collections` | Search or list top XRPL NFT collections with live floor prices |
| `get_collection` | Get collection floor price and cheapest live listings by issuer + taxon |
| `get_nft` | Get metadata, active offers, stolen status, and Hawk link for an NFTokenID |
| `get_forsale` | Search live XRPL NFT for-sale listings with price & issuer/taxon filters |
| `get_hot_list` | Get the 24-hour trending / hot XRPL NFT collections |
| `get_tokens` | List tracked XRPL tokens (`$BWTZ`, `$BTCK`, etc.) with live prices & AMM data |
| `get_token` | Get live price, market cap, supply, and AMM data for any XRPL token |
| `get_token_history` | Get OHLCV / price history for an XRPL token |
| `check_stolen` | Check whether an XRPL NFT or wallet is flagged on the Hawk stolen blocklist |
| `get_events` | Get recent live XRPL NFT ledger events (sales, offers, floor changes) |
| `get_wallet_nfts` | Get paginated NFTs held by an XRPL wallet (`r...`) |
| `get_buy_link` | Get an in-house XTREME Hawk checkout link (1% broker fee, non-custodial Xaman signing, never holds keys or links outside Hawk) |

## Quickstart

### Option 1: Remote Streamable HTTP (no install)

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

### Option 2: Local stdio via `npx` (Claude Desktop / Cursor)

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

Read tools work free (rate-limited by IP). Passing an API key from https://hawk.xtremerippleprotocol.online/developers/ unlocks higher rate limits and live uncached REST responses.

## Security & Custody

This MCP server is **read-only and non-custodial**. It never holds private keys and never signs transactions. `get_buy_link` returns an in-house `https://hawk.xtremerippleprotocol.online/trade/?nft=...` checkout URL where the buyer signs directly in Xaman through Hawk's broker (1% XTREME fee).

## License

MIT
