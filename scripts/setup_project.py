#!/usr/bin/env python3
"""
AI Hairstyle App - Project Structure Generator
This script creates the complete folder structure and files for the AI Hairstyle Visualization app.
"""

import os
import json
from pathlib import Path

def create_directory(path):
    """Create directory if it doesn't exist"""
    Path(path).mkdir(parents=True, exist_ok=True)
    print(f"✅ Created directory: {path}")

def create_file(path, content=""):
    """Create file with content"""
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"📄 Created file: {path}")

def setup_project_structure():
    """Create the complete project structure"""
    print("🚀 Setting up AI Hairstyle App project structure...")
    
    # Main project directories
    directories = [
        "frontend/src/components/auth",
        "frontend/src/components/hairstyle", 
        "frontend/src/components/appointment",
        "frontend/src/components/admin",
        "frontend/src/components/common",
        "frontend/src/pages",
        "frontend/src/services",
        "frontend/src/context",
        "frontend/src/hooks",
        "frontend/src/utils",
        "frontend/src/types",
        "frontend/src/assets/images",
        "frontend/src/assets/icons",
        "frontend/public",
        "backend/src/controllers",
        "backend/src/models", 
        "backend/src/routes",
        "backend/src/middleware",
        "backend/src/utils",
        "backend/src/config",
        "backend/uploads/profiles",
        "backend/uploads/hairstyles", 
        "backend/uploads/generated",
        "backend/logs",
        "ai-service/models/pretrained",
        "ai-service/services",
        "ai-service/utils",
        "ai-service/routes",
        "ai-service/config",
        "ai-service/uploads",
        "ai-service/generated",
        "database/seeds",
        "database/migrations",
        "docs"
    ]
    
    # Create all directories
    for directory in directories:
        create_directory(directory)
    
    print("\n📁 Project structure created successfully!")

def create_root_files():
    """Create root level files"""
    print("\n📄 Creating root files...")
    
    # .gitignore
    gitignore_content = """# Dependencies
node_modules/
venv/
__pycache__/

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Build outputs
build/
dist/
generated/

# Logs
*.log
logs/

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# Uploads
uploads/*
!uploads/.gitkeep

# IDE
.vscode/
.idea/

# Database
*.db
*.sqlite
"""
    create_file(".gitignore", gitignore_content)
    
    # README.md
    readme_content = """# 🎨 AI Hairstyle Visualization & Appointment Booking App

A comprehensive full-stack application that uses artificial intelligence to help users visualize different hairstyles on their photos and book appointments with professional stylists.

## 🚀 Quick Start

### Prerequisites
- Node.js (v16+)
- Python (v3.8+) 
- MongoDB

### Setup Commands
1. Frontend: `cd frontend && npm install && npm start`
2. Backend: `cd backend && npm install && npm run dev`
3. AI Service: `cd ai-service && python -m venv venv && venv\\Scripts\\activate && pip install -r requirements.txt && python app.py`

### Access URLs
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- AI Service: http://localhost:5001

## 📋 Features
- 🤖 AI-powered hairstyle visualization
- 👤 User authentication and profiles  
- 📅 Appointment booking system
- 🔧 Admin dashboard
- 📱 Responsive design

Built with React, Node.js, Python Flask, and MongoDB.
"""
    create_file("README.md", readme_content)
    
    # Docker Compose
    docker_compose_content = """version: '3.8'

services:
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - REACT_APP_API_URL=http://localhost:5000/api
      - REACT_APP_AI_SERVICE_URL=http://localhost:5001/api
    depends_on:
      - backend

  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=development
      - MONGODB_URI=mongodb://mongodb:27017/hairstyle_db
      - JWT_SECRET=your-secret-key
      - AI_SERVICE_URL=http://ai-service:5001
    depends_on:
      - mongodb
      - ai-service

  ai-service:
    build: ./ai-service
    ports:
      - "5001:5001"
    environment:
      - FLASK_ENV=development
    volumes:
      - ./ai-service/uploads:/app/uploads
      - ./ai-service/generated:/app/generated

  mongodb:
    image: mongo:6.0
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db

volumes:
  mongodb_data:
"""
    create_file("docker-compose.yml", docker_compose_content)

def create_frontend_files():
    """Create frontend files"""
    print("\n⚛️ Creating frontend files...")
    
    # Package.json
    frontend_package = {
        "name": "hairstyle-frontend",
        "version": "0.1.0",
        "private": True,
        "dependencies": {
            "react": "^18.2.0",
            "react-dom": "^18.2.0",
            "react-scripts": "5.0.1",
            "typescript": "^4.9.5",
            "axios": "^1.4.0",
            "react-router-dom": "^6.14.2",
            "lucide-react": "^0.263.1",
            "react-hook-form": "^7.45.2"
        },
        "devDependencies": {
            "@types/react": "^18.2.15",
            "@types/react-dom": "^18.2.7",
            "@types/react-router-dom": "^5.3.3",
            "tailwindcss": "^3.3.3",
            "autoprefixer": "^10.4.14",
            "postcss": "^8.4.26"
        },
        "scripts": {
            "start": "react-scripts start",
            "build": "react-scripts build", 
            "test": "react-scripts test",
            "eject": "react-scripts eject"
        },
        "browserslist": {
            "production": [">0.2%", "not dead", "not op_mini all"],
            "development": ["last 1 chrome version", "last 1 firefox version", "last 1 safari version"]
        }
    }
    create_file("frontend/package.json", json.dumps(frontend_package, indent=2))
    
    # Tailwind Config
    tailwind_config = """module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#faf5ff',
          100: '#f3e8ff', 
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
        }
      }
    },
  },
  plugins: [],
}"""
    create_file("frontend/tailwind.config.js", tailwind_config)
    
    # Frontend .env
    frontend_env = """REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_AI_SERVICE_URL=http://localhost:5001/api
REACT_APP_APP_NAME=AI Hairstyle Studio"""
    create_file("frontend/.env", frontend_env)
    
    # CSS files
    index_css = """@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}"""
    create_file("frontend/src/index.css", index_css)
    
    create_file("frontend/src/App.css", ".App {\n  text-align: center;\n}")
    
    # HTML template
    index_html = """<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="icon" href="%PUBLIC_URL%/favicon.ico" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#000000" />
    <meta name="description" content="AI Hairstyle Visualization App" />
    <title>AI Hairstyle Studio</title>
  </head>
  <body>
    <noscript>You need to enable JavaScript to run this app.</noscript>
    <div id="root"></div>
  </body>
</html>"""
    create_file("frontend/public/index.html", index_html)
    
    # React components
    app_tsx = """import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import WelcomePage from './pages/WelcomePage';
import './App.css';

const App: React.FC = () => {
  return (
    <Router>
      <div className="App min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
        <main className="container mx-auto px-4 py-8 min-h-screen">
          <Routes>
            <Route path="/" element={<WelcomePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

export default App;"""
    create_file("frontend/src/App.tsx", app_tsx)
    
    # Index.tsx
    index_tsx = """import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);"""
    create_file("frontend/src/index.tsx", index_tsx)
    
    # Welcome Page
    welcome_page = """import React from 'react';
import { Link } from 'react-router-dom';

const WelcomePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-red-400">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center text-white mb-16">
          <h1 className="text-5xl font-bold mb-4">🎨 AI Hairstyle Studio</h1>
          <p className="text-xl text-pink-100 max-w-2xl mx-auto">
            Transform your look with AI-powered hairstyle visualization
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center max-w-md mx-auto mt-8">
            <button className="w-full sm:w-auto bg-white text-purple-600 font-semibold py-3 px-8 rounded-full hover:bg-pink-50 transition-all duration-300">
              Get Started
            </button>
            <button className="w-full sm:w-auto bg-transparent border-2 border-white text-white font-semibold py-3 px-8 rounded-full hover:bg-white hover:text-purple-600 transition-all duration-300">
              Sign In
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 text-center text-white">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
            <h3 className="text-xl font-semibold mb-2">📸 AI Visualization</h3>
            <p className="text-pink-100">See how different hairstyles look on you</p>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
            <h3 className="text-xl font-semibold mb-2">✂️ Vast Catalog</h3>
            <p className="text-pink-100">Choose from hundreds of curated styles</p>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
            <h3 className="text-xl font-semibold mb-2">📅 Easy Booking</h3>
            <p className="text-pink-100">Book appointments instantly</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WelcomePage;"""
    create_file("frontend/src/pages/WelcomePage.tsx", welcome_page)

def create_backend_files():
    """Create backend files"""
    print("\n🔧 Creating backend files...")
    
    # Package.json
    backend_package = {
        "name": "hairstyle-backend",
        "version": "1.0.0",
        "description": "Backend API for AI Hairstyle App",
        "main": "server.js",
        "scripts": {
            "start": "node server.js",
            "dev": "nodemon server.js",
            "test": "jest"
        },
        "dependencies": {
            "express": "^4.18.2",
            "mongoose": "^7.4.2", 
            "bcryptjs": "^2.4.3",
            "jsonwebtoken": "^9.0.1",
            "cors": "^2.8.5",
            "helmet": "^7.0.0",
            "express-rate-limit": "^6.8.1",
            "multer": "^1.4.5-lts.1",
            "validator": "^13.9.0",
            "morgan": "^1.10.0",
            "dotenv": "^16.3.1"
        },
        "devDependencies": {
            "nodemon": "^3.0.1",
            "jest": "^29.6.2"
        }
    }
    create_file("backend/package.json", json.dumps(backend_package, indent=2))
    
    # Backend .env
    backend_env = """NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/hairstyle_db
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d
AI_SERVICE_URL=http://localhost:5001
FRONTEND_URL=http://localhost:3000"""
    create_file("backend/.env", backend_env)
    
    # Server.js
    server_js = """const app = require('./src/app');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📱 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  console.log(`🤖 AI Service URL: ${process.env.AI_SERVICE_URL || 'http://localhost:5001'}`);
});

process.on('unhandledRejection', (err) => {
  console.log('Unhandled Rejection:', err);
  server.close(() => {
    process.exit(1);
  });
});"""
    create_file("backend/server.js", server_js)
    
    # App.js
    app_js = """const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Logging
app.use(morgan('combined'));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'hairstyle-backend'
  });
});

// Test route
app.get('/api/test', (req, res) => {
  res.json({
    message: 'Backend is working! 🚀',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

module.exports = app;"""
    create_file("backend/src/app.js", app_js)

def create_ai_service_files():
    """Create AI service files"""
    print("\n🤖 Creating AI service files...")
    
    # Requirements.txt
    requirements = """Flask==2.3.2
Flask-CORS==4.0.0
Pillow==10.0.0
numpy==1.24.3
opencv-python==4.8.0.74
requests==2.31.0
python-dotenv==1.0.0
gunicorn==21.0.1"""
    create_file("ai-service/requirements.txt", requirements)
    
    # AI Service .env
    ai_env = """FLASK_ENV=development
PORT=5001
UPLOAD_FOLDER=./uploads
GENERATED_FOLDER=./generated
MAX_CONTENT_LENGTH=10485760
ALLOWED_EXTENSIONS=jpg,jpeg,png,webp"""
    create_file("ai-service/.env", ai_env)
    
    # Flask App
    app_py = """from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import os
import io
from PIL import Image
import uuid
from datetime import datetime

app = Flask(__name__)
CORS(app, origins=['http://localhost:3000'])

# Configuration
UPLOAD_FOLDER = './uploads'
GENERATED_FOLDER = './generated'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

# Create directories
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(GENERATED_FOLDER, exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'service': 'ai-service',
        'mode': 'mock'
    })

@app.route('/api/generate-hairstyle', methods=['POST'])
def generate_hairstyle():
    try:
        if 'image' not in request.files:
            return jsonify({'success': False, 'error': 'No image provided'}), 400
        
        file = request.files['image']
        hairstyle_id = request.form.get('hairstyleId', 'default')
        
        if not allowed_file(file.filename):
            return jsonify({'success': False, 'error': 'Invalid file type'}), 400
        
        # Mock processing - save and return image
        unique_filename = f"{uuid.uuid4()}.jpg"
        file_path = os.path.join(GENERATED_FOLDER, unique_filename)
        
        image = Image.open(file.stream)
        image = image.convert('RGB')
        image.save(file_path, 'JPEG', quality=90)
        
        return jsonify({
            'success': True,
            'data': {
                'generatedImageUrl': f'/api/generated-image/{unique_filename}',
                'hairstyleId': hairstyle_id,
                'processingTime': 'mock_mode'
            }
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/generated-image/<filename>')
def serve_generated_image(filename):
    try:
        file_path = os.path.join(GENERATED_FOLDER, filename)
        if os.path.exists(file_path):
            return send_file(file_path, mimetype='image/jpeg')
        return jsonify({'error': 'Image not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print('🤖 Starting AI Service (Mock Mode)')
    print('🌐 Access at: http://localhost:5001')
    app.run(host='0.0.0.0', port=5001, debug=True)"""
    create_file("ai-service/app.py", app_py)

def create_development_scripts():
    """Create development scripts"""
    print("\n📜 Creating development scripts...")
    
    # PowerShell start script
    start_ps1 = """# Start Development Environment
Write-Host "🚀 Starting AI Hairstyle App Development Environment" -ForegroundColor Cyan

# Start Backend
Write-Host "Starting Backend..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location backend; npm run dev"

Start-Sleep 3

# Start AI Service  
Write-Host "Starting AI Service..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location ai-service; if (Test-Path venv) { venv\\Scripts\\Activate.ps1 } else { Write-Host 'Please create virtual environment first: python -m venv venv' }; python app.py"

Start-Sleep 3

# Start Frontend
Write-Host "Starting Frontend..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location frontend; npm start"

Write-Host "`n✅ All services starting!" -ForegroundColor Green
Write-Host "🌐 Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "🔧 Backend: http://localhost:5000" -ForegroundColor Cyan  
Write-Host "🤖 AI Service: http://localhost:5001" -ForegroundColor Cyan"""
    create_file("start-dev.ps1", start_ps1)
    
    # Stop script
    stop_ps1 = """# Stop Development Environment
Write-Host "🛑 Stopping AI Hairstyle App" -ForegroundColor Red

Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
Get-Process -Name "python" -ErrorAction SilentlyContinue | Stop-Process -Force

Write-Host "✅ All services stopped" -ForegroundColor Green"""
    create_file("stop-dev.ps1", stop_ps1)
    
    # Setup script
    setup_ps1 = """# Setup Development Environment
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
venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
if ($LASTEXITCODE -ne 0) { Write-Host "❌ AI Service setup failed" -ForegroundColor Red; exit 1 }
Set-Location ..

Write-Host "`n🎉 Setup complete! Run .\\start-dev.ps1 to start development" -ForegroundColor Green"""
    create_file("setup-dev.ps1", setup_ps1)

def main():
    """Main function to set up the entire project"""
    print("=" * 60)
    print("🎨 AI HAIRSTYLE APP - PROJECT GENERATOR")
    print("=" * 60)
    
    try:
        # Setup project structure
        setup_project_structure()
        
        # Create all files
        create_root_files()
        create_frontend_files()
        create_backend_files()
        create_ai_service_files()
        create_development_scripts()
        
        print("\n" + "=" * 60)
        print("🎉 PROJECT SETUP COMPLETE!")
        print("=" * 60)
        print("\n📋 NEXT STEPS:")
        print("1. Run: .\\setup-dev.ps1 (to install dependencies)")
        print("2. Start MongoDB service")
        print("3. Run: .\\start-dev.ps1 (to start all services)")
        print("\n🌐 Access URLs:")
        print("• Frontend: http://localhost:3000")
        print("• Backend API: http://localhost:5000")  
        print("• AI Service: http://localhost:5001")
        print("\n✨ Happy coding!")
        
    except Exception as e:
        print(f"\n❌ Error during setup: {e}")
        print("Please check permissions and try again.")

if __name__ == "__main__":
    main()