$ErrorActionPreference = 'Stop'
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw 'Node 24 não encontrado. Instale ou habilite o Node e tente novamente.' }
& $node.Source (Join-Path $PSScriptRoot 'demo-control.mjs') start
if ($LASTEXITCODE -ne 0) { throw 'Inicialização não concluída. Consulte STATUS-KITCHEN-TABLE-2-8.ps1 e os logs privados.' }