#!/usr/bin/env python3
"""Capturas do guia do Editor de Letras (SPEC editor-tour-guia v1.1.0, D15).

Anexa ao Electron REAL do PIANO (dev mode, porta CDP em PIANO_CDP_PORT) e grava
7 PNG 1280x800 em public/img/docs-editor/editor-<passo>.png (sem sufixo de idioma),
interface em pt-BR, dados de demonstração sem PII.

Pré-requisitos (feitos pela UI real, não por script):
  - perfil limpo (XDG_CONFIG_HOME isolado), assistente de 1ª inicialização concluído;
  - single "Demonstração" com 6 frases (Editar letra), áudio de demonstração anexado
    e as 6 frases marcadas (Marcar) com o áudio tocando; layout Piano; editor na música.
  - a captura "abrir-colecao" é feita ANTES de criar o single, na tela "Comece por aqui"
    (rode com a variável STEP=abrir-colecao num perfil ainda sem músicas).

Uso:
  PIANO_CDP_PORT=9240 python3 scripts/editor-guide/capture_editor.py              # 6 passos
  PIANO_CDP_PORT=9240 STEP=abrir-colecao python3 scripts/editor-guide/capture_editor.py
Requer: websockets, Pillow.
"""
import asyncio
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from cdp import Cdp  # noqa: E402

PORT = int(os.environ.get("PIANO_CDP_PORT", "9240"))
URL_PART = os.environ.get("PIANO_URL_PART", ":5195/?")
OUT = os.environ.get("OUT", os.path.normpath(os.path.join(HERE, "..", "..", "public", "img", "docs-editor")))
MAIN = "document.querySelector('.editor__main')"


async def scroll(c, y):
    await c.js(f"{MAIN}.scrollTop={y}")
    await asyncio.sleep(0.6)


async def park(c):
    """Tira o mouse de cima da interface (sem hover/tooltip residual)."""
    await c.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": 5, "y": 520})
    await asyncio.sleep(0.4)


async def shot(c, name):
    from PIL import Image

    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f"editor-{name}.png")
    await c.shot(path)
    im = Image.open(path).convert("RGB")
    assert im.size == (1280, 800), im.size
    # 128 cores: cada PNG fica <= 200 KB sem perder a legibilidade do texto
    im.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(path, optimize=True)


async def main():
    c = await Cdp.attach(PORT, URL_PART)
    await c.send(
        "Emulation.setDeviceMetricsOverride",
        {"width": 1280, "height": 800, "deviceScaleFactor": 1, "mobile": False},
    )
    if os.environ.get("STEP") == "abrir-colecao":
        await park(c)
        await shot(c, "abrir-colecao")
        return
    await c.js("document.querySelector('audio')?.pause()")

    # 6 prévia + player (topo)
    await c.js("document.querySelector('audio').currentTime=0.9")
    await scroll(c, 0)
    await park(c)
    await shot(c, "previa-player")

    # 3/4/5 frase em edição (scroll 300: player ainda embutido; Marcar e Background visíveis)
    await scroll(c, 300)
    await park(c)
    await shot(c, "editar-estrofe")
    await shot(c, "marcar-tempo")
    await shot(c, "fundo")
    await scroll(c, 0)

    # 2 colar letra
    await c.click("[data-testid=paste-lyric-btn]")
    await asyncio.sleep(0.8)
    await c.click("[data-testid=paste-lyric-textarea]")
    await park(c)
    await shot(c, "colar-letra")
    await c.js("document.querySelector('[data-testid=paste-lyric-modal] .paste-lyric__close').click()")
    await asyncio.sleep(0.6)

    # 7 trocar layout (menu aberto, nada selecionado)
    await c.click("[data-testid=editor-layout-switch]")
    await asyncio.sleep(0.6)
    await park(c)
    await shot(c, "trocar-layout")
    for t in ("keyDown", "keyUp"):
        await c.send(
            "Input.dispatchKeyEvent",
            {"type": t, "key": "Escape", "code": "Escape", "windowsVirtualKeyCode": 27},
        )


if __name__ == "__main__":
    asyncio.run(main())
