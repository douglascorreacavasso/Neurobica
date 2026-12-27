# -*- coding: utf-8 -*-
"""Neuróbica no Windows: programa próprio, com janela própria (WebView2), sem navegador e sem console.

  neurobica.exe                       abre o programa
  neurobica.exe --teste-janela <json> abre a janela, confere a tela e fecha (usado no teste do instalador)

O jogo é servido só em 127.0.0.1, dentro do próprio processo, e fecha junto com a janela.
A versão de celular (PWA) continua sendo o mesmo index.html publicado na internet.
"""
# Janela do Windows • infraestrutura Codex, 27/12/2026
def janela_desktop(win):
    """Windows. Reutiliza o cabeçalho do aplicativo, sem título duplicado."""
    import sys
    if sys.platform != 'win32' or not hasattr(win.events, 'before_show'):
        return win

    def comando_janela_v2(action):
        import ctypes as c
        from ctypes import wintypes as w
        u = c.WinDLL('user32')
        h = w.HWND(win.native.Handle.ToInt64())
        if action in ('min', 'max', 'close'):
            cmd = {'min':0xf020,'max':0xf120 if u.IsZoomed(h) else 0xf030,'close':0xf060}
            u.PostMessageW(h, 0x112, cmd[action], 0)
        elif action == 'move':
            u.PostMessageW(h, 0xA1, 2, 0)
        elif win.resizable and not u.IsZoomed(h):
            hit = {'w':10,'e':11,'n':12,'nw':13,'ne':14,'s':15,'sw':16,'se':17}
            if action in hit:
                u.PostMessageW(h, 0xA1, hit[action], 0)

    attached = False
    def attach():
        nonlocal attached
        if attached:
            return
        from System.Drawing import Region
        from System.Drawing.Drawing2D import GraphicsPath
        from System.Windows.Forms import FormWindowState, FormBorderStyle, Screen
        form = win.native
        def resize(*args):
            if form.IsDisposed or form.WindowState == FormWindowState.Minimized:
                return
            w, h = int(form.Width), int(form.Height)
            if min(w, h) < 64:
                return
            if form.WindowState == FormWindowState.Maximized:
                form.Region = None
                return
            r = min(30, round(14 * int(getattr(form, 'DeviceDpi', 96)) / 96))
            shape = GraphicsPath()
            try:
                shape.AddArc(0, 0, 2*r, 2*r, 180, 90)
                shape.AddArc(w-2*r, 0, 2*r, 2*r, 270, 90)
                shape.AddLine(w, r, w, h)
                shape.AddLine(w, h, 0, h)
                shape.CloseFigure()
                form.Region = Region(shape)
            finally:
                shape.Dispose()
        def monitor(*args):
            if form.WindowState == FormWindowState.Normal:
                form.MaximizedBounds = Screen.FromControl(form).WorkingArea
        form.FormBorderStyle = getattr(FormBorderStyle, 'None')
        attached = True
        form.Resize += resize
        form.LocationChanged += monitor
        monitor()
        resize()

    def loaded():
        if not win.evaluate_js(r"""
(() => {
 if (document.getElementById('desktop-controls-v2')) return true;
 const api = window.pywebview?.api;
 if (!api?.comando_janela_v2) return false;
 const send = action => api.comando_janela_v2(action);
 document.body.style.margin='0';
 const box = document.createElement('div');
 box.id = 'desktop-controls-v2';
 box.setAttribute('role','group');
 box.setAttribute('aria-label','Janela');
 box.style.cssText='display:flex;align-items:center;gap:4px;position:fixed;right:10px;top:8px;z-index:2147483646;color:#fff;user-select:none';
 const grip=document.createElement('span');
 grip.textContent='⠿';
 grip.title='Arrastar janela';
 grip.style.cssText='cursor:move;font:20px/28px Segoe UI Symbol,sans-serif;padding:0 4px;color:inherit';
 box.append(grip);
 for (const [act,icon,label] of [['min','−','Minimizar'],['max','□','Maximizar ou restaurar'],['close','×','Fechar']]) {
   const b=document.createElement('button');
   b.type='button'; b.title=label; b.setAttribute('aria-label',label);
   b.textContent=icon;
   b.style.cssText='all:initial;box-sizing:border-box;display:grid;place-items:center;width:30px;height:30px;cursor:pointer;font:16px/1 Segoe UI,sans-serif;color:inherit;border:1px solid #8886;border-radius:8px;background:#8882';
   b.onmouseenter=()=>b.style.background=act==='close'?'#c03232':'#8885';
   b.onmouseleave=()=>b.style.background='#8882';
   b.onfocus=()=>b.style.outline='2px solid currentColor';
   b.onblur=()=>b.style.outline='';
   b.onclick=e=>{e.stopPropagation();send(act)};
   box.append(b);
 }
 document.body.append(box);
 let head;
 function sync(){
   const next=document.querySelector('header') || document.querySelector('header,.topbar,.topo,.top,.titulo');
   if(next && next!==head){
     head=next;
     head.style.setProperty('padding-right','148px','important');
     head.style.setProperty('box-sizing','border-box','important');
     if(getComputedStyle(head).display==='flex') head.style.flexWrap='wrap';
   }
   const bounds=head?.getBoundingClientRect();
   box.style.top=(bounds && bounds.top>=-1 && bounds.top<32 ? Math.max(5,bounds.top+(Math.min(62,bounds.height)-30)/2):7)+'px';
   box.style.color=head?getComputedStyle(head).color:'white';
   box.style.background=(!bounds || bounds.bottom<34 || bounds.top>32)?'#202329':'transparent';
   if(box.style.background==='#202329'||box.style.background==='rgb(32, 35, 41)') box.style.color='white';
   box.style.borderRadius='8px';
   box.hidden=!!document.fullscreenElement;
   box.style.display=box.hidden?'none':'flex';
 }
 sync();
 window.addEventListener('resize',sync);
 document.addEventListener('fullscreenchange',sync);
 window.addEventListener('scroll',sync,{passive:true});
 new MutationObserver(()=>{if(!head?.isConnected)sync();if(!box.isConnected)document.body.append(box)}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('mousedown',e=>{
   if(e.button!==0 || e.target.closest('button,input,textarea,a,select,[role=button],[onclick],[contenteditable],label,canvas,svg,.chip,[data-action]'))return;
   if(e.target===grip || e.target===head || (head?.contains(e.target)&&e.target.matches('h1,h2,.brand,.marca,strong,small'))){
     e.preventDefault();send(e.detail===2?'max':'move');
   }
 });
 for(const [edge,style] of Object.entries({n:'top:0;left:6px;right:6px;height:4px',s:'bottom:0;left:6px;right:6px;height:4px',w:'left:0;top:6px;bottom:6px;width:4px',e:'right:0;top:6px;bottom:6px;width:4px',sw:'left:0;bottom:0',se:'right:0;bottom:0',nw:'left:0;top:0',ne:'right:0;top:0'})){
   const el=document.createElement('div');
   el.style.cssText='position:fixed;z-index:2147483647;cursor:'+edge+'-resize;'+style+(edge.length===2?';width:9px;height:9px':'');
   el.onmousedown=e=>{if(!e.button){e.preventDefault();send(edge)}};
   document.body.append(el);
 }
 return true;
})()

"""):
            return
        from System import Action
        win.native.Invoke(Action(attach))

    win.expose(comando_janela_v2)
    win.events.loaded += loaded
    return win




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
