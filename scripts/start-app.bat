@echo off
echo Setting up Node.js environment...
set NODE_PATH=d:\ai-hairstyle-app\node\node-v18.18.0-win-x64
set PATH=%NODE_PATH%;%PATH%

echo Starting AI Hairstyle App...
echo.
echo Frontend will be available at: http://localhost:3000
echo Backend API will be available at: http://localhost:5000
echo.

cd /d "d:\ai-hairstyle-app\frontend"
start "Frontend Server" cmd /k "npm start"

timeout /t 3 /nobreak >nul

cd /d "d:\ai-hairstyle-app\backend"
start "Backend Server" cmd /k "npm run dev"

echo.
echo Both servers are starting up...
echo Close this window when you're done with the application.
pause
