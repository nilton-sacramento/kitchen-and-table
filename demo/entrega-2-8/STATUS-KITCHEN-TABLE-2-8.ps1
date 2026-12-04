$ErrorActionPreference = 'Stop'
& node (Join-Path $PSScriptRoot 'demo-control.mjs') status
if ($LASTEXITCODE -ne 0) { throw 'Não foi possível confirmar o estado; consulte o arquivo estado.json privado.' }