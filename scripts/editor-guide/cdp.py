"""Cliente CDP minimo (websockets) para capturar o Electron real do PIANO."""
import asyncio, base64, json, urllib.request
import websockets


def pages(port):
    with urllib.request.urlopen(f"http://127.0.0.1:{port}/json") as r:
        return list(t for t in json.load(r) if t["type"] == "page")


class Cdp:
    def __init__(self, ws):
        self.ws, self.seq = ws, 0

    @classmethod
    async def attach(cls, port, url_contains):
        pgs = pages(port)
        page = next(p for p in pgs if url_contains in p["url"])
        ws = await websockets.connect(page["webSocketDebuggerUrl"], max_size=50_000_000)
        self = cls(ws)
        await self.send("Runtime.enable")
        await self.send("Page.enable")
        return self

    async def send(self, method, params=None):
        self.seq += 1
        rid = self.seq
        await self.ws.send(json.dumps({"id": rid, "method": method, "params": params or {}}))
        while True:
            data = json.loads(await self.ws.recv())
            if data.get("id") == rid:
                if "error" in data:
                    raise RuntimeError(f"{method}: {data['error']}")
                return data.get("result", {})

    async def js(self, expr):
        r = await self.send("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True})
        if "exceptionDetails" in r:
            raise RuntimeError(str(r["exceptionDetails"])[:400])
        return r["result"].get("value")

    async def shot(self, path):
        r = await self.send("Page.captureScreenshot", {"format": "png"})
        open(path, "wb").write(base64.b64decode(r["data"]))

    async def key(self, code, key, shift=False):
        mod = 8 if shift else 0
        for t in ("keyDown", "keyUp"):
            await self.send("Input.dispatchKeyEvent", {"type": t, "code": code, "key": key,
                            "windowsVirtualKeyCode": 0, "modifiers": mod})

    async def click(self, selector):
        box = await self.js(f"""(()=>{{const e=document.querySelector({json.dumps(selector)});if(!e)return null;
          e.scrollIntoView({{block:'center'}});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()""")
        if not box:
            raise RuntimeError(f"nao achou {selector}")
        x, y = box
        for t in ("mouseMoved", "mousePressed", "mouseReleased"):
            await self.send("Input.dispatchMouseEvent", {"type": t, "x": x, "y": y, "button": "left", "clickCount": 1})
        await asyncio.sleep(0.4)


async def set_viewport(cdp, width, height):
    """Janela 1280x800 (D8): Electron nao expoe Browser.setWindowBounds; fixa o viewport do renderer real."""
    await cdp.send("Emulation.setDeviceMetricsOverride",
                   {"width": width, "height": height, "deviceScaleFactor": 1, "mobile": False})
