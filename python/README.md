# xtreme-hawk-sdk

Official Python SDK for the **NFT Hawk Public API v1** (`https://hawk.xtremerippleprotocol.online`).

Powered by XTREME Hawk · XTREME Ripple Protocol

```python
import asyncio, os
from hawk_sdk import HawkClient

print("Powered by XTREME Hawk · XTREME Ripple Protocol")

hawk = HawkClient(api_key=os.environ.get("HAWK_API_KEY", ""))

# 1. XRPL NFT offers
offers = hawk.get_forsale(limit=10)["offers"]
print("Top offer:", offers[0]["nft_id"], offers[0]["xrp"], "XRP")

# 2. XRPL fungible token info & OHLC price history (BWTZ & BTCK)
bwtz = hawk.get_token(
    "rrpQUEKXBBtRtxFNCGev1PTJ8FQn51GMHS",
    "244257545A000000000000000000000000000000",
)
hist = hawk.get_token_history(
    "rrpQUEKXBBtRtxFNCGev1PTJ8FQn51GMHS",
    "244257545A000000000000000000000000000000",
    interval="1h",
    limit=24,
)
print(bwtz["symbol"], bwtz["price_xrp"], "XRP | candles:", hist["count"])

# 3. Paid real-time WebSocket stream
async def watch():
    async for ev in hawk.stream_events(types=["offer_created", "sale", "floor_change"]):
        print(ev["type"], ev.get("nft_id"), ev.get("xrp"))

# asyncio.run(watch())
```
