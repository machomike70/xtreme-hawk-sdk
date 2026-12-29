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