# 🎨 AI Hairstyle Visualization & Appointment Booking App

A comprehensive full-stack application that uses artificial intelligence to help users visualize different hairstyles on their photos and book appointments with professional stylists.

## 📁 Project Structure

```
ai-hairstyle-app/
├── src/                    # Source code
│   ├── frontend/          # React frontend application
│   ├── backend/           # Node.js backend API
│   ├── ai-service/        # Python AI service
│   ├── database/          # Database configurations
│   ├── node/             # Node.js utilities
│   ├── flux.ipynb        # AI model notebooks
│   └── flux_clean.ipynb  # Cleaned AI model notebook
├── docs/                  # Documentation
├── scripts/              # Setup and utility scripts
├── tests/                # Test files
├── docker-compose.yml    # Docker configuration
├── README.md            # Project documentation
└── .gitignore          # Git ignore rules
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v16+)
- Python (v3.8+)
- MongoDB
- Git

### Setup Commands
1. **Install dependencies and start services:**
   ```bash
   # Frontend
   cd src/frontend && npm install && npm start

   # Backend
   cd src/backend && npm install && npm run dev

   # AI Service
   cd src/ai-service && python -m venv venv && venv\Scripts\activate && pip install -r requirements.txt && python app.py
   ```

2. **Alternative: Use setup scripts**
   ```bash
   # Run the automated setup
   cd scripts && python setup_project.py
   ```

### Access URLs
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- AI Service: http://localhost:5001

## 📋 Features
- 🤖 AI-powered hairstyle visualization using Flux models
- 👤 User authentication and profiles
- 📅 Appointment booking system
- 🔧 Admin dashboard
- 📱 Responsive design
- 🐳 Docker containerization support

## 🛠️ Technology Stack

**Frontend:**
- React.js
- TypeScript/JavaScript
- CSS/SCSS

**Backend:**
- Node.js
- Express.js
- MongoDB

**AI Service:**
- Python
- Flask
- Flux AI models
- OpenCV
- Pillow

**DevOps:**
- Docker & Docker Compose
- Git & GitHub

Built with modern web technologies for a seamless user experience.
