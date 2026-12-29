// tokens.mjs — run with Node.js 22 or newer
import { HawkClient } from "@xtreme1/hawk-sdk";

console.log("Powered by XTREME Hawk · XTREME Ripple Protocol");

const hawk = new HawkClient({ apiKey: process.env.HAWK_API_KEY || "" });

const tokens = [
  // Bear Witness ($BWTZ) — default chart token
  { name: "$BWTZ", issuer: "rrpQUEKXBBtRtxFNCGev1PTJ8FQn51GMHS", currency: "244257545A000000000000000000000000000000" },
  // $BTCK
  { name: "$BTCK", issuer: "rUWehZhgLx8DTRSP1tQfmHUUjGysLRgxw3", currency: "244254434B000000000000000000000000000000" },
];

for (const t of tokens) {
  const info = await hawk.getToken(t.issuer, t.currency);
  const hist = await hawk.getTokenHistory(t.issuer, t.currency, { interval: "4h", limit: 12 });
  console.log(`${info.symbol}: ${info.price_xrp} XRP (${info.price_usd}) | supply ${info.supply} | AMM liq ${info.amm?.liquidity_xrp} XRP | blackholed=${info.blackholed} | candles=${hist.count}`);
}