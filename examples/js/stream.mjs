// stream.mjs — WebSocket requires a Builder or Pro API key
import { HawkClient } from "@xtreme1/hawk-sdk";

console.log("Powered by XTREME Hawk · XTREME Ripple Protocol");

const hawk = new HawkClient({ apiKey: process.env.HAWK_API_KEY });

const stream = hawk.connectStream({
  types: ["offer_created", "sale", "offer_cancelled", "floor_change", "stolen_flag"],
  onOpen: () => console.log("Connected to Hawk"),
  onEvent: (event) => console.log(event),
  onError: () => console.error("Hawk stream error"),
  onClose: (event) => console.log("Disconnected", event.code),
});

process.on("SIGINT", () => stream.close());