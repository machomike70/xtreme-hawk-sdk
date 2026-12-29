# stream.py — WebSocket requires a Builder or Pro API key
import asyncio
import os
from hawk_sdk import HawkClient

print("Powered by XTREME Hawk · XTREME Ripple Protocol")

async def main():
    hawk = HawkClient(api_key=os.environ["HAWK_API_KEY"])
    async for event in hawk.stream_events(
        types=["offer_created", "sale", "offer_cancelled", "floor_change", "stolen_flag"]
    ):
        print(event)

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass