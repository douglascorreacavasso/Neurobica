# -*- coding: utf-8 -*-
"""Neuróbica no Windows: programa próprio, com janela própria (WebView2), sem navegador e sem console.

  neurobica.exe                       abre o programa
  neurobica.exe --teste-janela <json> abre a janela, confere a tela e fecha (usado no teste do instalador)

O jogo é servido só em 127.0.0.1, dentro do próprio processo, e fecha junto com a janela.
A versão de celular (PWA) continua sendo o mesmo index.html publicado na internet.
"""
# Janela do Windows • infraestrutura Codex, 27/12/2026
"""Moldura Windows para a janela principal. Mantém cliente, eventos e menu do sistema."""
def janela_desktop(app):
    import sys
    if sys.platform != "win32":
        return app
    if hasattr(app, "winfo_id"):
        def attach():
            import ctypes as c
            root = c.windll.user32.GetAncestor(app.winfo_id(), 2)
            if root:
                _moldura_windows(root, app)
        app.bind("<Map>", lambda e: attach() if e.widget is app else None, add="+")
        app.after(60, attach)
    elif hasattr(app.events, "before_show"):
        def attach():
            if hasattr(app.native, "Handle"):
                _moldura_windows(int(app.native.Handle.ToInt64()), app)
        app.events.before_show += attach
    return app


def _moldura_windows(hwnd, owner):
    import ctypes as c
    from ctypes import wintypes as w
    import logging
    if getattr(owner, "_desktop_frame_hwnd", None) == hwnd:
        return
    u, g, cc = (c.WinDLL(x) for x in ("user32", "gdi32", "comctl32"))
    ptr, num, uint, rect = c.c_void_p, c.c_ssize_t, c.c_size_t, w.RECT
    callback = c.WINFUNCTYPE(num, ptr, w.UINT, uint, num, uint, uint)
    def api(lib, name, out, *types):
        fn = getattr(lib, name)
        fn.restype, fn.argtypes = out, types
        return fn
    forward = api(cc, "DefSubclassProc", num, ptr, w.UINT, uint, num)
    install = api(cc, "SetWindowSubclass", w.BOOL, ptr, callback, uint, uint)
    remove = api(cc, "RemoveWindowSubclass", w.BOOL, ptr, callback, uint)
    region = api(u, "SetWindowRgn", c.c_int, ptr, ptr, w.BOOL)
    rounded = api(g, "CreateRoundRectRgn", ptr, *([c.c_int] * 6))
    box = api(g, "CreateRectRgn", ptr, *([c.c_int] * 4))
    union = api(g, "CombineRgn", c.c_int, ptr, ptr, ptr, c.c_int)
    delete = api(g, "DeleteObject", w.BOOL, ptr)
    zoom = api(u, "IsZoomed", w.BOOL, ptr)
    iconic = api(u, "IsIconic", w.BOOL, ptr)
    bounds = api(u, "GetWindowRect", w.BOOL, ptr, c.POINTER(rect))
    dc_for = api(u, "GetWindowDC", ptr, ptr)
    release = api(u, "ReleaseDC", c.c_int, ptr, ptr)
    paint = api(u, "FillRect", c.c_int, ptr, c.POINTER(rect), ptr)
    brush = api(g, "CreateSolidBrush", ptr, w.DWORD)
    font = api(g, "GetStockObject", ptr, c.c_int)
    select = api(g, "SelectObject", ptr, ptr, ptr)
    text = api(u, "DrawTextW", c.c_int, ptr, w.LPCWSTR, c.c_int, c.POINTER(rect), w.UINT)
    color = api(g, "SetTextColor", w.DWORD, ptr, w.DWORD)
    mode = api(g, "SetBkMode", c.c_int, ptr, c.c_int)
    title = api(u, "GetWindowTextW", c.c_int, ptr, w.LPWSTR, c.c_int)
    post = api(u, "PostMessageW", w.BOOL, ptr, w.UINT, uint, num)
    style = api(u, "GetWindowLongW", w.LONG, ptr, c.c_int)
    position = api(u, "SetWindowPos", w.BOOL, ptr, ptr, *([c.c_int] * 5))
    dpi = api(u, "GetDpiForWindow", w.UINT, ptr) if hasattr(u, "GetDpiForWindow") else lambda h: 96
    adjust = api(u, "AdjustWindowRectExForDpi", w.BOOL, c.POINTER(rect), w.DWORD, w.BOOL, w.DWORD, w.UINT) if hasattr(u, "AdjustWindowRectExForDpi") else None
    classic = api(u, "AdjustWindowRectEx", w.BOOL, c.POINTER(rect), w.DWORD, w.BOOL, w.DWORD)
    last = None

    def frame(h, msg, wp, lp, ident, data):
        nonlocal last
        try:
            if msg == 0x82:  # WM_NCDESTROY
                remove(h, proc, ident)
            elif msg in (0x83, 5, 0x85, 0x86, 0x84, 0xa1, 0xae, 0xaf):
                flags = style(h, -16)
                if flags & 0xc00000 != 0xc00000 or iconic(h) or u.GetMenu(w.HWND(h)):
                    return forward(h, msg, wp, lp)
                scale = (dpi(h) or 96) / 96
                full = bool(zoom(h))
                edge = round((8 if full else 3) * scale)
                bar, button, radius = round(27*scale), round(42*scale), round(14*scale)
                # Preserve native client margins. WinForms uses these to recover RestoreBounds.
                if not full:
                    margins = rect()
                    args = (c.byref(margins), flags, False, style(h, -20))
                    valid = adjust(*args, dpi(h) or 96) if adjust else classic(*args)
                    if valid and margins.right > 0 and -margins.top > margins.right:
                        edge = margins.right
                        bar = -margins.top - edge
                if msg == 0x83 and lp:  # WM_NCCALCSIZE
                    r = c.cast(lp, c.POINTER(rect)).contents
                    r.left += edge
                    r.right -= edge
                    r.top += edge + bar
                    r.bottom -= edge
                    return 0
                r = rect()
                bounds(h, c.byref(r))
                width, height = r.right-r.left, r.bottom-r.top
                if msg == 5 and width > 60 and height > 60:
                    key = (width, height, full, radius)
                    if last != key:
                        last = key
                        if full:
                            region(h, None, True)
                        else:
                            top = rounded(0, 0, width+1, height+1, radius*2, radius*2)
                            bottom = box(0, radius, width, height)
                            if top and bottom and union(top, top, bottom, 2) and region(h, top, True):
                                top = None  # Windows owns the region after success.
                            if top:
                                delete(top)
                            if bottom:
                                delete(bottom)
                elif msg in (0x85, 0x86, 0xae, 0xaf):
                    dc = dc_for(h)
                    if dc:
                        bg = brush(0x261a10)
                        old = select(dc, font(17))
                        try:
                            for band in ((0,0,width,edge+bar),(0,edge+bar,edge,height),
                                         (width-edge,edge+bar,width,height),(edge,height-edge,width-edge,height)):
                                paint(dc, c.byref(rect(*band)), bg)
                            mode(dc, 1)
                            color(dc, 0xefe5da)
                            caption = c.create_unicode_buffer(300)
                            title(h, caption, len(caption))
                            right = width-edge
                            text(dc, caption.value, -1, c.byref(rect(radius,edge,right-3*button,edge+bar)), 0x8824)
                            for i, label in enumerate(("×", "❐" if full else "□", "–")):
                                x = right-(i+1)*button
                                text(dc, label, -1, c.byref(rect(x,edge,x+button,edge+bar)), 0x25)
                        finally:
                            select(dc, old)
                            delete(bg)
                            release(h, dc)
                    return 1 if msg == 0x86 else 0
                elif msg == 0x84:  # WM_NCHITTEST
                    x, y = c.c_short(lp).value-r.left, c.c_short(lp >> 16).value-r.top
                    if not full and flags & 0x40000:
                        side = -1 if x < edge else 1 if x >= width-edge else 0
                        if y < edge:
                            return 13 if side < 0 else 14 if side > 0 else 12
                        if y >= height-edge:
                            return 16 if side < 0 else 17 if side > 0 else 15
                        if side:
                            return 10 if side < 0 else 11
                    if y < edge + bar:
                        slot = (width-edge-1-x) // button
                        if slot == 0:
                            return 20
                        if slot == 1 and flags & 0x10000:
                            return 9
                        if slot == 2 and flags & 0x20000:
                            return 8
                        return 2
                    return 1
                elif msg == 0xa1 and wp in (8,9,20):
                    post(h, 0x112, {8:0xf020, 9:0xf120 if full else 0xf030, 20:0xf060}[wp], 0)
                    return 0
        except Exception:
            logging.exception("Falha na moldura da janela")
        return forward(h, msg, wp, lp)

    proc = callback(frame)
    if install(hwnd, proc, 311, 0):
        owner._desktop_frame_ref = proc
        owner._desktop_frame_hwnd = hwnd
        position(hwnd, None, 0, 0, 0, 0, 0x37)



import functools
import hashlib
import http.server
import json
import os
import shutil
import sys
import threading
import time
from pathlib import Path

NOME = "Neuróbica"
APP_ID = "DouglasCorreaCavasso.neurobica"
CONGELADO = getattr(sys, "frozen", False)
WEB = Path(sys.executable).parent / "web" if CONGELADO else Path(__file__).resolve().parents[1]
ICONE = WEB / "icone.ico"
# Porta fixa: o progresso fica guardado por endereço, então ela não pode mudar entre versões.
PORTA = 20000 + int(hashlib.sha256(APP_ID.encode()).hexdigest(), 16) % 9000
MANUAL = "MANUAL_NEUROBICA.docx"


def pasta_dados():
    base = os.environ.get("NEUROBICA_DADOS")
    if base:
        return Path(base)
    return Path(os.environ.get("LOCALAPPDATA") or Path.home() / ".local/share") / "neurobica"


class Manipulador(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/__neurobica__/manual" or self.headers.get("Origin") != f"http://127.0.0.1:{PORTA}":
            self.send_error(404)
            return
        self.send_response(204)
        self.end_headers()
        if os.name == "nt":
            os.startfile(str(WEB / MANUAL))

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


def subir():
    # No Windows, allow_reuse_address deixaria dois programas na mesma porta.
    http.server.ThreadingHTTPServer.allow_reuse_address = os.name != "nt"
    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", PORTA), functools.partial(Manipulador, directory=str(WEB)))
    servidor.daemon_threads = True
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    return servidor


def trazer_progresso_antigo(dados):
    """A primeira versão abria no Edge; traz o progresso de lá uma única vez, sem apagar o original."""
    antigo = dados / "perfil-janela" / "Default" / "Local Storage"
    novo = dados / "janela" / "EBWebView" / "Default" / "Local Storage"
    if antigo.is_dir() and not novo.exists():
        try:
            shutil.copytree(antigo, novo, ignore=shutil.ignore_patterns("LOCK"))
        except OSError:
            shutil.rmtree(novo, ignore_errors=True)


def mensagem(texto):
    if os.name == "nt":
        import ctypes
        ctypes.windll.user32.MessageBoxW(None, texto, NOME, 0x40)
    else:
        print(texto, file=sys.stderr)


def focar_janela_aberta():
    if os.name != "nt":
        return False
    import ctypes
    u = ctypes.windll.user32
    u.FindWindowW.restype = ctypes.c_void_p
    for f in (u.ShowWindow, u.SetForegroundWindow):
        f.argtypes = [ctypes.c_void_p] + ([ctypes.c_int] if f is u.ShowWindow else [])
    h = u.FindWindowW(None, NOME)
    if not h:
        return False
    u.ShowWindow(h, 9)  # restaura se estiver minimizada
    u.SetForegroundWindow(h)
    return True


AO_CARREGAR = """(function(){
  if(window.__neurobicaDesktop)return; window.__neurobicaDesktop=true;
  var abrir=window.open;
  window.open=function(u){
    if(String(u).indexOf('MANUAL_NEUROBICA.docx')>=0){fetch('/__neurobica__/manual',{method:'POST'});return null;}
    return abrir.apply(window,arguments);
  };
})()"""

CONFERIR = """JSON.stringify({titulo:document.title,texto:document.body.innerText.trim().length,
  botoes:document.querySelectorAll('button').length,desktop:!!window.__neurobicaDesktop,
  progresso:(function(){try{localStorage.setItem('neurobica_teste','1');var ok=localStorage.getItem('neurobica_teste')==='1';
  localStorage.removeItem('neurobica_teste');return ok}catch(e){return false}})()})"""


def principal():
    relatorio = None
    if len(sys.argv) == 3 and sys.argv[1] == "--teste-janela":
        relatorio = Path(sys.argv[2])
    try:
        servidor = subir()
    except OSError:
        if not focar_janela_aberta():
            mensagem("O Neuróbica não abriu porque outro programa está usando a porta dele. Feche o outro programa e tente de novo.")
            return 1
        return 0
    codigo = {"valor": 1 if relatorio else 0}
    try:
        import webview
        if os.name == "nt":
            import ctypes
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(APP_ID)
        dados = pasta_dados()
        dados.mkdir(parents=True, exist_ok=True)
        trazer_progresso_antigo(dados)
        webview.settings["ALLOW_DOWNLOADS"] = True
        janela = janela_desktop(webview.create_window(NOME, f"http://127.0.0.1:{PORTA}/index.html", width=1280, height=860,
                                       min_size=(420, 560), background_color="#1C2127", text_select=True))
        janela.events.loaded += lambda *a: janela.run_js(AO_CARREGAR)

        def conferir():
            resultado = {"ok": False, "motor": None}
            try:
                fim = time.monotonic() + 60
                while time.monotonic() < fim and not resultado["ok"]:
                    time.sleep(.5)
                    bruto = janela.run_js(CONFERIR)
                    r = json.loads(bruto) if isinstance(bruto, str) else (bruto or {})
                    resultado.update(r, motor=webview.renderer)
                    resultado["ok"] = bool("Neur" in r.get("titulo", "") and r.get("botoes", 0) > 3 and r.get("texto", 0) > 100
                                           and r.get("desktop") and r.get("progresso"))
            except Exception as e:
                resultado["erro"] = repr(e)
            relatorio.write_text(json.dumps(resultado, ensure_ascii=False, indent=2), encoding="utf-8")
            codigo["valor"] = 0 if resultado["ok"] else 1
            janela.destroy()

        opcoes = {"private_mode": False, "storage_path": str(dados / "janela"), "icon": str(ICONE)}
        if os.name == "nt":
            opcoes["gui"] = "edgechromium"
        webview.start(conferir if relatorio else None, **opcoes)
    except Exception as e:
        if relatorio:
            relatorio.write_text(json.dumps({"ok": False, "erro": repr(e)}, ensure_ascii=False), encoding="utf-8")
        else:
            mensagem(f"Não foi possível abrir a janela do Neuróbica.\n\n{e}\n\nInstale o Microsoft Edge WebView2 Runtime e tente de novo.")
        return 1
    finally:
        servidor.shutdown()
    return codigo["valor"]


if __name__ == "__main__":
    sys.exit(principal())
