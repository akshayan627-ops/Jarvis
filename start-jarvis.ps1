Set-Location $PSScriptRoot
Write-Host "Starting JarvisOS..." -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "Node.js is not installed. Install Node.js LTS, then run this again." -ForegroundColor Red
  Read-Host "Press Enter to exit"
  exit 1
}

npm config set registry https://registry.npmjs.org/ | Out-Null

if (-not (Test-Path ".env.local") -and (Test-Path ".env.example")) {
  Copy-Item ".env.example" ".env.local"
  Write-Host "Created .env.local from .env.example" -ForegroundColor Green
}

if (Test-Path "package-lock.json") {
  Write-Host "Refreshing package lock for your machine..." -ForegroundColor Yellow
  Remove-Item "package-lock.json" -Force
}

if (-not (Test-Path "node_modules")) {
  Write-Host "Installing dependencies. This only happens the first time." -ForegroundColor Yellow
  npm install --registry=https://registry.npmjs.org/
  if ($LASTEXITCODE -ne 0) {
    Write-Host "npm install failed. Close VS Code/terminals using this folder, delete node_modules, then run this file again." -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
  }
}

Start-Process "http://localhost:4173"
Write-Host "JarvisOS is running. Keep this window open. Press Ctrl+C to stop." -ForegroundColor Green
npm.cmd run dev
