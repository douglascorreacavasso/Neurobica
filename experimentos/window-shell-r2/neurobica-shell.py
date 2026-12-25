# -*- coding: utf-8 -*-
"""Neuróbica no Windows: programa próprio, com janela própria (WebView2), sem navegador e sem console.

  neurobica.exe                       abre o programa
  neurobica.exe --teste-janela <json> abre a janela, confere a tela e fecha (usado no teste do instalador)

O jogo é servido só em 127.0.0.1, dentro do próprio processo, e fecha junto com a janela.
A versão de celular (PWA) continua sendo o mesmo index.html publicado na internet.
"""
import sys as _shell_sys, types as _shell_types
_shell_mod=_shell_types.ModuleType('shell_window')
_shell_sys.modules['shell_window']=_shell_mod
exec('"""Generic Windows desktop chrome for pywebview. No application operations."""\nimport ctypes\nimport os\nfrom pathlib import Path\nimport threading\n\nWINDOW_JS=r"""\n(()=>{if(document.querySelector(\'#desktop-shell-controls\'))return true;\nconst h=document.querySelector(\'header.barra,header\')||document.body;\nconst c=document.createElement(\'span\');c.id=\'desktop-shell-controls\';c.role=\'group\';c.setAttribute(\'aria-label\',\'Controles da janela\');\nconst s=document.createElement(\'style\');s.textContent=\'#desktop-shell-controls{display:inline-flex;align-items:center;gap:4px;margin-left:auto;flex-shrink:0;z-index:9999;color:inherit;float:right}#desktop-shell-controls button{width:36px;height:30px;border:1px solid currentColor;border-radius:8px;background:transparent;color:inherit;font:16px system-ui;cursor:pointer;padding:0}#desktop-shell-controls button:hover{background:rgba(128,160,190,.22)}#desktop-shell-controls button:last-child:hover{background:#a93752;color:white}#desktop-shell-controls button:focus-visible{outline:2px solid #87baf8}.desktop-shell-drag{min-width:36px;min-height:28px;cursor:grab;display:inline-block}.desktop-shell-fallback{position:fixed;top:12px;right:12px;background:rgba(12,28,48,.88);padding:3px;border-radius:8px;color:white}\';\ndocument.head.append(s);if(h===document.body)c.className=\'desktop-shell-fallback\';const d=document.createElement(\'span\');d.className=\'desktop-shell-drag\';d.title=\'Arrastar janela\';d.onpointerdown=e=>{if(e.button===0)window.pywebview.api.shell_action(\'drag\')};d.ondblclick=()=>window.pywebview.api.shell_action(\'max\');c.append(d);\nfor(const [x,label,glyph] of [[\'min\',\'Minimizar\',\'−\'],[\'max\',\'Maximizar ou restaurar\',\'□\'],[\'close\',\'Fechar\',\'×\']]){const b=document.createElement(\'button\');b.type=\'button\';b.dataset.action=x;b.setAttribute(\'aria-label\',label);b.title=label;b.textContent=glyph;b.onclick=()=>window.pywebview.api.shell_action(x);c.append(b)}\nh.append(c);const reconcile=()=>{if(h===document.body||getComputedStyle(h).display===\'none\'){if(c.parentElement!==document.body)document.body.append(c);c.classList.add(\'desktop-shell-fallback\')}else{if(c.parentElement!==h)h.append(c);c.classList.remove(\'desktop-shell-fallback\')}};new MutationObserver(reconcile).observe(document.documentElement,{attributes:true,attributeFilter:[\'class\',\'style\']});reconcile();document.addEventListener(\'keydown\',e=>{if(e.altKey&&e.code===\'Space\'){e.preventDefault();c.querySelector(\'button\').focus()}});return true})()\n"""\n\ndef options():\n    return dict(frameless=True,easy_drag=False,shadow=False) if os.name=="nt" else {}\n\nclass Shell:\n    def __init__(self,window):\n        self.window=window; self.ready=threading.Event();self.error=None;self.native=None\n        self._resize_start=None\n        self._prepare_lock=threading.Lock()\n        if os.name!="nt": return\n        window.expose(self.shell_action)\n        window.events.shown += self._shown\n        window.events.loaded += self._loaded\n\n    def _ui(self,fn):\n        from System import Action\n        n=self.window.native\n        if n.InvokeRequired:n.Invoke(Action(fn))\n        else:fn()\n\n    def _shown(self,*_):\n        with self._prepare_lock:\n            if self.ready.is_set():return\n            try:\n                self.native=self.window.native\n                self._ui(self._setup)\n            except Exception as e:\n                self.error=repr(e)\n                try:\n                    from System.Windows.Forms import FormBorderStyle\n                    self._ui(lambda: setattr(self.window.native,"FormBorderStyle",FormBorderStyle.Sizable))\n                except Exception:pass\n            finally:self.ready.set()\n\n    def _setup(self):\n        from System.Windows.Forms import FormWindowState,Padding,Screen,MouseButtons,Cursors\n        from System.Drawing import Region,Rectangle,ColorTranslator\n        n=self.native\n        n.BackColor=ColorTranslator.FromHtml(self.window.background_color)\n        n.MaximizedBounds=Screen.FromHandle(n.Handle).WorkingArea\n        n.KeyPreview=True\n        # Use a 7 px client border, not a Windows title bar.\n        def shape(*_):\n            prev=n.Region\n            if n.WindowState==FormWindowState.Maximized:\n                n.Padding=Padding(0);n.Region=None\n            elif n.WindowState==FormWindowState.Normal:\n                n.Padding=Padding(7)\n                gdi=ctypes.windll.gdi32\n                gdi.CreateRoundRectRgn.restype=ctypes.c_void_p\n                gdi.DeleteObject.argtypes=[ctypes.c_void_p]\n                hrgn=gdi.CreateRoundRectRgn(0,0,n.Width+1,n.Height+1,18,18)\n                if hrgn:\n                    from System import IntPtr,Int64\n                    n.Region=Region.FromHrgn(IntPtr(Int64(ctypes.c_ssize_t(hrgn).value)));gdi.DeleteObject(hrgn)\n            if prev is not None and prev != n.Region:prev.Dispose()\n        self.shape=shape\n        def edge(x,y):\n            return (-1 if x<7 else 1 if x>=n.ClientSize.Width-7 else 0,-1 if y<7 else 1 if y>=n.ClientSize.Height-7 else 0)\n        self.edge=edge\n        def calculate(bounds,dx,dy,ex,ey):\n            # Preserve the opposite edges, honor minimum size.\n            l,t,w,h=bounds\n            nw=max(n.MinimumSize.Width,w+ex*dx) if ex else w\n            nh=max(n.MinimumSize.Height,h+ey*dy) if ey else h\n            return(l+w-nw if ex<0 else l,t+h-nh if ey<0 else t,nw,nh)\n        self.resize_bounds=calculate\n        def down(_,e):\n            if e.Button!=MouseButtons.Left or n.WindowState!=FormWindowState.Normal:return\n            ex,ey=edge(e.X,e.Y)\n            if ex or ey:\n                q=n.MousePosition;b=n.Bounds;self._resize_start=(q.X,q.Y,(b.X,b.Y,b.Width,b.Height),ex,ey);n.Capture=True\n        def move(_,e):\n            if self._resize_start:\n                x,y,b,ex,ey=self._resize_start;q=n.MousePosition\n                n.Bounds=Rectangle(*calculate(b,q.X-x,q.Y-y,ex,ey))\n            else:\n                ex,ey=edge(e.X,e.Y)\n                n.Cursor=Cursors.SizeNWSE if ex*ey>0 else Cursors.SizeNESW if ex*ey<0 else Cursors.SizeWE if ex else Cursors.SizeNS if ey else Cursors.Default\n        def up(*_):self._resize_start=None;n.Capture=False\n        n.Resize+=shape;n.MouseDown+=down;n.MouseMove+=move;n.MouseUp+=up;n.MouseCaptureChanged+=lambda *_: setattr(self,"_resize_start",None) if not n.Capture else None\n        self._events=(shape,down,move,up)\n        shape()\n\n    def _loaded(self,*_):\n        if os.name=="nt":\n            if not self.ready.is_set():self._shown()\n            if self.error:raise RuntimeError(self.error)\n            self.window.evaluate_js(WINDOW_JS)\n\n    def shell_action(self,action):\n        if action not in ("min","max","close","drag"):return False\n        if not self.ready.wait(5) or self.error:return False\n        if action=="close":self.window.destroy();return True\n        if action=="min":self.window.minimize();return True\n        if action=="max":\n            from System.Windows.Forms import FormWindowState,Screen\n            def toggle():\n                n=self.native\n                if n.WindowState==FormWindowState.Maximized:n.WindowState=FormWindowState.Normal\n                else:n.MaximizedBounds=Screen.FromHandle(n.Handle).WorkingArea;n.WindowState=FormWindowState.Maximized\n            self._ui(toggle);return True\n        if action=="drag":\n            # Let Windows move the frameless form; no arbitrary input/coordinates.\n            def drag():\n                u=ctypes.windll.user32\n                u.SendMessageW.argtypes=[ctypes.c_void_p,ctypes.c_uint,ctypes.c_size_t,ctypes.c_ssize_t]\n                u.ReleaseCapture();u.SendMessageW(self.native.Handle.ToInt64(),0xA1,2,0)\n            self._ui(drag);return True\n\ndef attach(window):\n    return Shell(window)\n',_shell_mod.__dict__)
if len(_shell_sys.argv)==3 and _shell_sys.argv[1]=='--shell-qa':
    exec('import json,os,time,sys\nfrom pathlib import Path\nimport webview\nfrom shell_window import options,attach\nout=Path(sys.argv[2])\nhtml=\'<!doctype html><html><head><meta charset="utf-8"></head><body style="background:#152237;color:white"><style>html.foco header.barra{display:none!important}header{display:flex;flex-wrap:wrap;align-items:center;gap:8px}header a{color:white}</style><header class="barra" style="display:flex"><h1>Fixture sintética</h1><nav><a id="menu" href="#menu">Menu original</a></nav><button id="visual">Visual</button></header><button id="original">Controle original</button></body></html>\'\nwin=webview.create_window("QA da janela",html=html,width=850,height=650,min_size=(600,450),background_color="#152237",**options())\nshell=attach(win)\ndef qa():\n try:\n  if not shell.ready.wait(12):raise RuntimeError("shown timeout")\n  if shell.error:raise RuntimeError(shell.error)\n  win.events.loaded.wait(12)\n  for i in range(50):\n   if win.evaluate_js("Boolean(document.querySelector(\'#desktop-shell-controls\'))"):break\n   time.sleep(.1)\n  result={}\n  result[\'dom\']=win.evaluate_js("document.querySelectorAll(\'#desktop-shell-controls button\').length===3&&!!document.querySelector(\'#original\')")\n  result[\'aria\']=win.evaluate_js("[...document.querySelectorAll(\'#desktop-shell-controls button\')].every(x=>x.getAttribute(\'aria-label\'))")\n  win.evaluate_js("document.documentElement.classList.add(\'foco\')");time.sleep(.25)\n  result[\'focusFallback\']=win.evaluate_js("document.querySelector(\'#desktop-shell-controls\').parentElement===document.body&&getComputedStyle(document.querySelector(\'#desktop-shell-controls\')).display!==\'none\'")\n  win.evaluate_js("document.documentElement.classList.remove(\'foco\')");time.sleep(.25)\n  result[\'menuPreserved\']=win.evaluate_js("document.querySelector(\'#desktop-shell-controls\').parentElement===document.querySelector(\'header.barra\')&&!!document.querySelector(\'#menu\')&&!!document.querySelector(\'#visual\')")\n  result[\'dragBinding\']=win.evaluate_js("typeof document.querySelector(\'.desktop-shell-drag\').onpointerdown===\'function\'")\n  def geometry():\n   n=shell.native\n   import ctypes\n   from System.Windows.Forms import Screen\n   result[\'frameless\']=(ctypes.windll.user32.GetWindowLongW(ctypes.c_void_p(n.Handle.ToInt64()),-16)&0x00C00000)==0\n   result[\'round\']=n.Region is not None and not n.Region.IsVisible(0,0) and n.Region.IsVisible(n.Width//2,n.Height//2)\n   result[\'resizeEdges\']=shell.edge(1,1)==(-1,-1) and shell.edge(n.ClientSize.Width-1,n.ClientSize.Height-1)==(1,1)\n   result[\'resizeBounds\']=shell.resize_bounds((100,100,850,650),-100,-100,-1,-1)==(0,0,950,750)\n  shell._ui(geometry)\n  win.evaluate_js("document.querySelector(\'[data-action=max]\').click()");time.sleep(.4)\n  def maxcheck():\n   from System.Windows.Forms import FormWindowState,Screen\n   n=shell.native;result[\'max\']=n.WindowState==FormWindowState.Maximized and n.Region is None\n   result[\'workarea\']=Screen.FromHandle(n.Handle).WorkingArea.Contains(n.Bounds)\n  shell._ui(maxcheck)\n  win.evaluate_js("document.querySelector(\'[data-action=max]\').click()");time.sleep(.4)\n  def restorecheck():\n   from System.Windows.Forms import FormWindowState\n   n=shell.native;result[\'restore\']=n.WindowState==FormWindowState.Normal and n.Region is not None\n  shell._ui(restorecheck)\n  win.evaluate_js("document.dispatchEvent(new KeyboardEvent(\'keydown\',{key:\' \',code:\'Space\',altKey:true,bubbles:true}));")\n  result[\'keyboard\']=win.evaluate_js("document.activeElement.dataset.action===\'min\'")\n  win.evaluate_js("document.querySelector(\'[data-action=min]\').click()");time.sleep(.4)\n  def mincheck():\n   from System.Windows.Forms import FormWindowState\n   result[\'min\']=shell.native.WindowState==FormWindowState.Minimized\n  shell._ui(mincheck);win.restore();time.sleep(.2)\n  # Native window only; no desktop rails or app data.\n  def screenshot():\n   from System.Drawing import Bitmap,Graphics\n   b=Bitmap(shell.native.Width,shell.native.Height);g=Graphics.FromImage(b);dc=g.GetHdc()\n   try:\n    import ctypes\n    ctypes.windll.user32.PrintWindow(ctypes.c_void_p(shell.native.Handle.ToInt64()),ctypes.c_void_p(dc.ToInt64()),2)\n   finally:g.ReleaseHdc(dc);g.Dispose()\n   b.Save(str(out)+\'.png\');b.Dispose()\n  shell._ui(screenshot)\n  out.write_text(json.dumps(result),encoding=\'utf-8\')\n  win.evaluate_js("document.querySelector(\'[data-action=close]\').click()")\n except Exception as e:\n  import traceback\n  out.write_text(traceback.format_exc(),encoding=\'utf-8\');win.destroy()\nwebview.start(qa,gui=\'edgechromium\',private_mode=True)\n',{'__name__':'__main__'})
    _shell_sys.exit(0)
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
                                       min_size=(420, 560), background_color="#1C2127", text_select=True, **_shell_mod.options())
        _shell = _shell_mod.attach(janela)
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
