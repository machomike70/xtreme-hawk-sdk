"""Official Python SDK for NFT Hawk Public API v1."""
from __future__ import annotations

import asyncio
import json
from typing import Any, AsyncIterator
from urllib.parse import urlencode

import httpx
import websockets


class HawkClient:
    def __init__(self, api_key: str = "", base_url: str = "https://hawk.xtremerippleprotocol.online", timeout: float = 15.0) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def _headers(self) -> dict[str, str]:
        h = {"Accept": "application/json"}
        if self.api_key:
            h["Authorization"] = f"Bearer {self.api_key}"
        return h

    def _req(self, method: str, path: str, params: dict[str, Any] | None = None, body: dict[str, Any] | None = None) -> dict[str, Any]:
        with httpx.Client(timeout=self.timeout) as client:
            r = client.request(method, f"{self.base_url}{path}", headers=self._headers(), params=params, json=body)
            r.raise_for_status()
            return r.json()

    def get_status(self) -> dict[str, Any]:
        return self._req("GET", "/v1/status")

    def get_plans(self) -> dict[str, Any]:
        return self._req("GET", "/v1/billing/plans")

    def get_me(self) -> dict[str, Any]:
        return self._req("GET", "/v1/keys/me")

    def rotate_key(self) -> dict[str, Any]:
        return self._req("POST", "/v1/keys/rotate", body={})

    def revoke_key(self) -> dict[str, Any]:
        return self._req("POST", "/v1/keys/revoke", body={})

    def get_forsale(self, *, issuer: str = "", taxon: int | None = None, min_xrp: float | None = None,
                    max_xrp: float | None = None, hide_stolen: bool = True, limit: int = 50, offset: int = 0) -> dict[str, Any]:
        params: dict[str, Any] = {"hide_stolen": str(hide_stolen).lower(), "limit": limit, "offset": offset}
        if issuer: params["issuer"] = issuer
        if taxon is not None: params["taxon"] = taxon
        if min_xrp is not None: params["min_xrp"] = min_xrp
        if max_xrp is not None: params["max_xrp"] = max_xrp
        return self._req("GET", "/v1/forsale", params=params)

    def get_collections(self, limit: int = 50) -> dict[str, Any]:
        return self._req("GET", "/v1/collections", params={"limit": limit})

    def get_collection(self, issuer: str, taxon: int, limit: int = 50) -> dict[str, Any]:
        return self._req("GET", f"/v1/collections/{issuer}/{taxon}", params={"limit": limit})

    def get_tokens(self) -> dict[str, Any]:
        return self._req("GET", "/v1/tokens")

    def get_token(self, issuer: str, currency: str) -> dict[str, Any]:
        return self._req("GET", f"/v1/tokens/{issuer}/{currency}")

    def get_token_history(
        self,
        issuer: str,
        currency: str,
        *,
        interval: str = "1h",
        limit: int = 168,
        from_ts: float | None = None,
        to_ts: float | None = None,
    ) -> dict[str, Any]:
        params: dict[str, Any] = {"interval": interval, "limit": limit}
        if from_ts is not None:
            params["from_ts"] = from_ts
        if to_ts is not None:
            params["to_ts"] = to_ts
        return self._req("GET", f"/v1/tokens/{issuer}/{currency}/history", params=params)

    def get_nft(self, nft_id: str) -> dict[str, Any]:
        return self._req("GET", f"/v1/nft/{nft_id}")

    def get_wallet_nfts(self, account: str, *, page: int = 1, per_page: int = 100, q: str = "") -> dict[str, Any]:
        """NFTs held by a wallet, 100 per page (per_page max 200). Own XRPL node first, cached art and collection names."""
        params: dict[str, Any] = {"page": page, "per_page": per_page}
        if q:
            params["q"] = q
        return self._req("GET", f"/v1/wallets/{account}/nfts", params=params)

    def check_stolen(self, nft_id: str, wallet: str = "") -> dict[str, Any]:
        params = {"wallet": wallet} if wallet else None
        return self._req("GET", f"/v1/stolen/{nft_id}", params=params)

    def get_events(self, *, from_ledger: int = 0, types: list[str] | None = None, limit: int = 100) -> dict[str, Any]:
        params: dict[str, Any] = {"from_ledger": from_ledger, "limit": limit}
        if types: params["types"] = ",".join(types)
        return self._req("GET", "/v1/events", params=params)

    def buy(self, nft_id: str, offer_index: str | None = None) -> dict[str, Any]:
        """In-house 1% NFTokenBrokerFee buy flow via Hawk /v1/buy."""
        body: dict[str, Any] = {"nft_id": nft_id}
        if offer_index: body["offer_index"] = offer_index
        return self._req("POST", "/v1/buy", body=body)

    async def stream_events(self, *, types: list[str] | None = None, from_ledger: int = 0, reconnect: bool = True) -> AsyncIterator[dict[str, Any]]:
        if not self.api_key:
            raise ValueError("Builder or Pro API key required for WebSocket stream")
        last_ledger = from_ledger
        ws_base = self.base_url.replace("https://", "wss://").replace("http://", "ws://")
        while True:
            qs: dict[str, Any] = {}
            if types: qs["types"] = ",".join(types)
            if last_ledger > 0: qs["from_ledger"] = last_ledger
            else: qs["replay"] = "1"
            url = f"{ws_base}/v1/ws?{urlencode(qs)}" if qs else f"{ws_base}/v1/ws"
            try:
                async with websockets.connect(url, additional_headers={"Authorization": f"Bearer {self.api_key}"}) as ws:
                    async for raw in ws:
                        msg = json.loads(raw)
                        if msg.get("type") == "ping":
                            await ws.send(json.dumps({"type": "pong"}))
                            continue
                        lidx = int(msg.get("ledger_index") or 0)
                        if lidx > last_ledger:
                            last_ledger = lidx
                        yield msg
            except websockets.exceptions.ConnectionClosed as e:
                if not reconnect or e.code in (4401, 4403):
                    raise
                await asyncio.sleep(2.0)
            except Exception:
                if not reconnect:
                    raise
                await asyncio.sleep(2.0)
