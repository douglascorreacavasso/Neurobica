# servidor_local.ps1 — serve a pasta do Neuróbica em http://127.0.0.1 para quem BAIXOU o projeto (sem instalar nada).
# Chamado pelo INICIAR_NEUROBICA.bat. Abre o navegador sozinho; a página decide se é celular ou computador.
# Roda escondido (sem janela preta) e se encerra sozinho depois de $MinutosParado minutos sem nenhum pedido.
# Só atende este computador. Mesmo modelo do servidor do LAB (infraestrutura escrita por Claude, 16/11 e 25/11/2026).
param([int]$Porta = 0, [switch]$SemAbrir, [int]$MinutosParado = 30)
$ErrorActionPreference = 'Stop'
$raiz = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$tipos = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8';
  '.json'='application/json; charset=utf-8'; '.webmanifest'='application/manifest+json'; '.md'='text/plain; charset=utf-8';
  '.svg'='image/svg+xml'; '.png'='image/png'; '.ico'='image/x-icon' }
$ouvinte = $null
$portas = if($Porta -gt 0){ @($Porta) } else { 8770..8799 }
foreach($p in $portas){ try { $l = New-Object System.Net.HttpListener; $l.Prefixes.Add("http://127.0.0.1:$p/"); $l.Start(); $ouvinte = $l; $Porta = $p; break } catch { } }
if(-not $ouvinte){
  # Sem servidor, o arquivo direto também funciona; só não fica disponível sem internet.
  if(-not $SemAbrir){ Start-Process (Join-Path $raiz 'index.html') }
  exit 1
}
$url = "http://127.0.0.1:$Porta/index.html"
Write-Host ''; Write-Host "  Neuróbica rodando em $url"; Write-Host ''
if(-not $SemAbrir){ Start-Process $url }
try {
  while($ouvinte.IsListening){
    $pedido = $ouvinte.BeginGetContext($null, $null)
    if(-not $pedido.AsyncWaitHandle.WaitOne([TimeSpan]::FromMinutes($MinutosParado))){ break }
    $ctx = $ouvinte.EndGetContext($pedido); $res = $ctx.Response
    try {
      $caminho = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if([string]::IsNullOrEmpty($caminho)){ $caminho = 'index.html' }
      $arq = [System.IO.Path]::GetFullPath((Join-Path $raiz $caminho))
      if(-not $arq.StartsWith($raiz, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $arq -PathType Leaf)){
        $res.StatusCode = 404; $b = [Text.Encoding]::UTF8.GetBytes('não encontrado'); $res.OutputStream.Write($b, 0, $b.Length)
      } else {
        $ext = [System.IO.Path]::GetExtension($arq).ToLower()
        $res.ContentType = if($tipos.ContainsKey($ext)){ $tipos[$ext] } else { 'application/octet-stream' }
        $res.AddHeader('Cache-Control', 'no-cache')
        $fs = [System.IO.File]::OpenRead($arq); try { $res.ContentLength64 = $fs.Length; $fs.CopyTo($res.OutputStream) } finally { $fs.Dispose() }
      }
    } catch { try { $res.StatusCode = 500 } catch { } } finally { try { $res.OutputStream.Close() } catch { } }
  }
} finally { $ouvinte.Stop() }
