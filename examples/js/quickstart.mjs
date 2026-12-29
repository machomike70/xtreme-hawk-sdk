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