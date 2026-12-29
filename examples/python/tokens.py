# tokens.py
import os
from hawk_sdk import HawkClient

print("Powered by XTREME Hawk · XTREME Ripple Protocol")

hawk = HawkClient(api_key=os.environ.get("HAWK_API_KEY", ""))

tokens = [
    # Bear Witness ($BWTZ) — default chart token
    ("$BWTZ", "rrpQUEKXBBtRtxFNCGev1PTJ8FQn51GMHS", "244257545A000000000000000000000000000000"),
    # $BTCK
    ("$BTCK", "rUWehZhgLx8DTRSP1tQfmHUUjGysLRgxw3", "244254434B000000000000000000000000000000"),
]

for name, issuer, currency in tokens:
    info = hawk.get_token(issuer, currency)
    hist = hawk.get_token_history(issuer, currency, interval="4h", limit=12)
    liq = (info.get("amm") or {}).get("liquidity_xrp")
    print(f'{info["symbol"]}: {info["price_xrp"]} XRP (${info["price_usd"]}) | supply {info["supply"]} | AMM liq {liq} XRP | blackholed={info["blackholed"]} | candles={hist["count"]}')