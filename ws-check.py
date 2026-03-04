#!/usr/bin/env python3
# scripts/ws-check.py
# Usage: python scripts/ws-check.py wss://threatweave.io/ws/alerts

import asyncio
import sys
import json

async def check_websocket(url: str) -> bool:
    try:
        import websockets
    except ImportError:
        print("pip install websockets")
        sys.exit(1)

    print(f"▶ Connecting to {url}...")
    try:
        async with websockets.connect(url, open_timeout=10, close_timeout=5) as ws:
            print("✅ WebSocket connection established")

            # Send a ping-style message
            await ws.send(json.dumps({"type": "ping"}))

            # Wait for any response within 5 seconds
            try:
                msg = await asyncio.wait_for(ws.recv(), timeout=5.0)
                print(f"✅ Received response: {msg[:100]}")
            except asyncio.TimeoutError:
                # Timeout is OK — connection was established
                print("ℹ️  No response in 5s (connection alive, no message)")

            return True
    except Exception as e:
        print(f"❌ WebSocket check failed: {e}")
        return False

if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else "ws://localhost:8000/ws/alerts"
    ok = asyncio.run(check_websocket(url))
    sys.exit(0 if ok else 1)
