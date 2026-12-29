# @xtreme1/hawk-sdk

Official JS/TS SDK for the **NFT Hawk Public API v1** (`https://hawk.xtremerippleprotocol.online`).

Powered by XTREME Hawk · XTREME Ripple Protocol

```js
import { HawkClient } from "@xtreme1/hawk-sdk";

console.log("Powered by XTREME Hawk · XTREME Ripple Protocol");

const hawk = new HawkClient({ apiKey: process.env.HAWK_API_KEY || "" });

// 1. Live / cached XRPL NFT offers (stolen NFTs filtered by default)
const { offers } = await hawk.getForSale({ limit: 10 });

// 2. XRPL fungible token info & OHLC price history (BWTZ & BTCK)
const { tokens } = await hawk.getTokens();
const bwtz = await hawk.getToken(
  "rrpQUEKXBBtRtxFNCGev1PTJ8FQn51GMHS",
  "244257545A000000000000000000000000000000"
);
const history = await hawk.getTokenHistory(
  "rrpQUEKXBBtRtxFNCGev1PTJ8FQn51GMHS",
  "244257545A000000000000000000000000000000",
  { interval: "1h", limit: 24 }
);
console.log(bwtz.symbol, bwtz.price_xrp, "XRP | candles:", history.count);

// 3. Real-time WebSocket stream (Builder & Pro tiers)
const stream = hawk.connectStream({
  types: ["offer_created", "sale", "floor_change", "stolen_flag"],
  onEvent: (ev) => console.log(ev.type, ev.nft_id, ev.xrp),
});

// 4. In-house 1% NFTokenBrokerFee buy helper
const checkout = await hawk.buy(offers[0].nft_id, offers[0].offer_index);
```
