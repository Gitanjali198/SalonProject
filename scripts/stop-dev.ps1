# Stop Development Environment
Write-Host "🛑 Stopping AI Hairstyle App" -ForegroundColor Red

Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
Get-Process -Name "python" -ErrorAction SilentlyContinue | Stop-Process -Force

Write-Host "✅ All services stopped" -ForegroundColor Green