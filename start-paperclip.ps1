Set-Location $PSScriptRoot
$env:PAPERCLIP_UI_DEV_MIDDLEWARE = "true"
Write-Host "Starting Paperclip at http://localhost:3100 ..." -ForegroundColor Cyan
pnpm --filter @paperclipai/server exec tsx src/index.ts
