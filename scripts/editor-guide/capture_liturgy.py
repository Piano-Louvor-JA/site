#!/usr/bin/env python3
"""Prints do guia da Liturgia -> public/img/docs-liturgy/liturgy-<passo>.png (1280x800).

Anexa num PIANO Electron em dev com perfil ISOLADO (XDG_CONFIG_HOME), UI pt-BR.
Semeia um sábado de demonstração (sem PII) no storage do app: use só em perfil
descartável, porque sobrescreve a liturgia. Arquivos demo em /dev/shm/Culto-Demo.

Uso: PIANO_CDP_PORT=9241 python3 scripts/editor-guide/capture_liturgy.py
"""
import asyncio
import json
import os
import pathlib

from cdp import Cdp, pages, set_viewport

OUT = pathlib.Path(__file__).resolve().parents[2] / "public/img/docs-liturgy"
SEED = (pathlib.Path(__file__).parent / "seed_liturgy.js").read_text()


def click(title: str, nth: int = 0) -> str:
    """Clica o botão visível por title/texto; falha se não existir."""
    t = json.dumps(title)
    return (
        "(()=>{const b=[...document.querySelectorAll('button')].filter(e=>e.offsetParent&&"
        f"(e.title==={t}||e.innerText.trim()==={t}))[{nth}];"
        f"if(!b)throw new Error('sem botao '+{t});b.click();return 1}})()"
    )


PANEL = "(()=>{const b=document.querySelector('.liturgy-view__sidebar-toggle');if(b.getAttribute('aria-expanded')!=='true')b.click()})()"
# passos cujo print é de outra janela do app (projeção / controle)
WINDOWS = {"projetar": "local-text-player", "controle": "image-control-bar.html"}

# passo -> (ações, texto que PRECISA estar na tela na hora do print)
STEPS = {
    "visao-geral": ([], "Escola Sabatina"),
    "categoria": ([click("Adicionar categoria/separador à liturgia")], "Hora de Início"),
    "itens": ([click("Adicionar sub item")], "Adicionar Sub item"),
    "projetar": ([click("Projetar anotação")], "Boas-vindas"),
    "concluir": (["document.querySelectorAll('.liturgy-item__check-input')[1].click()"], "Boas-vindas"),
    "painel": ([PANEL], "Resumo do Evento"),
    "horarios": ([PANEL, click("Iniciar contagem regressiva")], "Término Estimado"),
    "aviso": (
        [
            PANEL,
            "(()=>{const t=document.querySelector('.liturgy-sidebar__note textarea');"
            "t.value='Microfones testados às 08:45. Diáconos na porta principal.';"
            "t.dispatchEvent(new Event('input',{bubbles:true}));t.scrollIntoView()})()",
        ],
        "Notas Gerais do Dia",
    ),
    "bloquear": ([click("Bloquear edição e exclusões")], "Liturgia do Culto"),
    "apagar": ([click("Apagar liturgia")], "Deseja apagar toda a liturgia"),
    "agendados": ([click("Itens Agendados")], "Nova programação"),
    "controle": ([click("Abrir controle das imagens")], "Fotos da semana"),
    "importar": (["IMPORT"], "Substituir"),
}


async def import_demo(cdp: Cdp) -> None:
    """Exporta a semana semeada e reimporta o arquivo: abre Substituir/Acrescentar."""
    await cdp.js(
        "(()=>{const s=JSON.parse(localStorage.user_data)['liturgy.state.pt'];"
        "URL.createObjectURL=(o)=>{window.__exp=o;return 'blob:demo'};"
        "HTMLAnchorElement.prototype.click=function(){};"
        "document.querySelector('[data-testid=liturgy-export]').click()})()"
    )
    await asyncio.sleep(1)
    demo = pathlib.Path("/dev/shm/Culto-Demo/liturgia-demo.json")
    demo.write_text(await cdp.js("window.__exp.text()"))
    root = (await cdp.send("DOM.getDocument"))["root"]["nodeId"]
    node = await cdp.send("DOM.querySelector", {"nodeId": root, "selector": "[data-testid=liturgy-import-input]"})
    await cdp.send("DOM.setFileInputFiles", {"nodeId": node["nodeId"], "files": [str(demo)]})


async def main() -> None:
    port = int(os.environ.get("PIANO_CDP_PORT", "9222"))
    OUT.mkdir(parents=True, exist_ok=True)
    cdp = await Cdp.attach(port, "?lang")
    await set_viewport(cdp, 1280, 800)
    only = os.environ.get("STEP")
    for step, (actions, expect) in STEPS.items():
        if only and step != only:
            continue
        # cada passo parte do mesmo estado: semeia e recarrega
        await cdp.js(SEED)
        await asyncio.sleep(9)
        await cdp.js("location.hash='#/liturgy'")
        await asyncio.sleep(3)
        await cdp.js(click("Sáb"))
        await asyncio.sleep(1)
        for action in actions:
            if action == "IMPORT":
                await import_demo(cdp)
            else:
                await cdp.js(action)
            await asyncio.sleep(1.5)
        target = cdp
        if step in WINDOWS:
            await asyncio.sleep(4)
            target = await Cdp.attach(port, WINDOWS[step])
            await set_viewport(target, 1280, 800)
            await asyncio.sleep(1)
        text = await target.js("document.body.innerText")
        if step not in WINDOWS and expect.lower() not in text.lower():
            raise RuntimeError(f"{step}: '{expect}' nao esta na tela")
        await target.shot(str(OUT / f"liturgy-{step}.png"))
        if step in WINDOWS:
            for page in pages(port):
                if "/electron/player/" in page["url"]:
                    root = await Cdp.attach(port, page["url"])
                    await root.js("setTimeout(()=>window.close(),100)")
            await asyncio.sleep(2)
        print("ok", step, flush=True)


if __name__ == "__main__":
    asyncio.run(main())
