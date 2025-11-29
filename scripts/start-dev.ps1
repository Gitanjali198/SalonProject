# Start Development Environment
Write-Host "Starting AI Hairstyle App Development Environment" -ForegroundColor Cyan

# Start Backend
Write-Host "Starting Backend..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location backend; npm run dev"

Start-Sleep 3

# Start AI Service  
Write-Host "Starting AI Service..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location ai-service; if (Test-Path venv) { venv\Scripts\Activate.ps1 } else { Write-Host 'Please create virtual environment first: python -m venv venv' }; python app.py"

Start-Sleep 3

# Start Frontend
Write-Host "Starting Frontend..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location frontend; npm start"

Write-Host "`nAll services starting!" -ForegroundColor Green
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "Backend: http://localhost:5000" -ForegroundColor Cyan  
Write-Host "AI Service: http://localhost:5001" -ForegroundColor Cyan