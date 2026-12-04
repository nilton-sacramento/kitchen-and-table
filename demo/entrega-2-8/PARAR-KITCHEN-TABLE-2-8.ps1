$ErrorActionPreference = 'Stop'
& node (Join-Path $PSScriptRoot 'demo-control.mjs') stop
if ($LASTEXITCODE -ne 0) { throw 'Parada não confirmada; nenhum outro processo foi encerrado.' }