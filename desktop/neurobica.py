# -*- coding: utf-8 -*-
"""Neuróbica no Windows: programa próprio, com janela própria (WebView2), sem navegador e sem console.

  neurobica.exe                       abre o programa
  neurobica.exe --teste-janela <json> abre a janela, confere a tela e fecha (usado no teste do instalador)

O jogo é servido só em 127.0.0.1, dentro do próprio processo, e fecha junto com a janela.
A versão de celular (PWA) continua sendo o mesmo index.html publicado na internet.
"""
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
        janela = webview.create_window(NOME, f"http://127.0.0.1:{PORTA}/index.html", width=1280, height=860,
                                       min_size=(420, 560), background_color="#1C2127", text_select=True)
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
