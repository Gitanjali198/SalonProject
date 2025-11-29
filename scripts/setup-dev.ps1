# Setup Development Environment
Write-Host "⚙️ Setting up AI Hairstyle App Development Environment" -ForegroundColor Cyan

# Frontend setup
Write-Host "📱 Setting up Frontend..." -ForegroundColor Green
Set-Location frontend
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "❌ Frontend setup failed" -ForegroundColor Red; exit 1 }
Set-Location ..

# Backend setup  
Write-Host "🔧 Setting up Backend..." -ForegroundColor Green
Set-Location backend
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "❌ Backend setup failed" -ForegroundColor Red; exit 1 }
Set-Location ..

# AI Service setup
Write-Host "🤖 Setting up AI Service..." -ForegroundColor Green
Set-Location ai-service
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
if ($LASTEXITCODE -ne 0) { Write-Host "❌ AI Service setup failed" -ForegroundColor Red; exit 1 }
Set-Location ..

Write-Host "`n🎉 Setup complete! Run .\start-dev.ps1 to start development" -ForegroundColor Green