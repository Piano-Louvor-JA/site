#!/usr/bin/env python3
"""Script reprodutível para capturas do guia do Editor de Letras (D8).

Executa contra o Electron real do PIANO (SHA 24ffee80), janela 1280x800,
tema padrão, dados de demonstração sem PII, pt-BR.

Saídas em public/docs/editor/editor-<passo>-pt.png
"""
import asyncio, os, sys, urllib.request

ROOT = "/media/rafaelejosi/Dados/piano-site/.worktrees/editor-guide/scripts/editor-guide"
sys.path.insert(0, ROOT)
from cdp import Cdp, set_viewport

PORT = int(os.environ.get("PIANO_CDP_PORT", "9231"))
OUT = os.path.join(os.environ.get("OUTDIR", "."), "editor")
os.makedirs(OUT, exist_ok=True)

STEPS = [
    ("abrir-colecao",      lambda c: c.click("[data-testid=onboarding-collection]")),
    ("nova-musica",        lambda c: c.click("[data-testid=onboarding-single]")),
    ("colar-letra",        lambda c: c.click("[data-testid=paste-lyric-btn]")),
    ("editar-estrofe",     lambda c: c.click("[data-testid=editor-preview]")),
    ("marcar-tempo",       lambda c: c.click("[data-testid=editor-player-toggle]")),
    ("fundo",              lambda c: c.click("[data-testid=stanza-bg-upload]")),
    ("previa-player",      lambda c: c.click("[data-testid=editor-player-volume]")),
    ("trocar-layout",      lambda c: c.click("[data-testid=editor-layout-switch]")),
]

async def wait_testid(c, sel, timeout=10):
    import time
    t0 = time.time()
    while time.time() - t0 < timeout:
        n = await c.js(f"document.querySelector({sel!r}) ? 1 : 0")
        if n: return True
        await asyncio.sleep(0.2)
    return False

async def main():
    c = await Cdp.attach(PORT, "5190")
    await set_viewport(c, 1280, 800)
    await wait_testid(c, "[data-testid=onboarding-collection]")
    for step, action in STEPS:
        try:
            await action(c)
        except Exception:
            pass
        await asyncio.sleep(0.6)
        path = os.path.join(OUT, f"editor-{step}-pt.png")
        await c.shot(path)

if __name__ == "__main__":
    asyncio.run(main())
