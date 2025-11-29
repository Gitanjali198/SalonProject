#!/usr/bin/env python3
"""
AI Hairstyle Service Startup Script
Runs the Flask app with Waitress WSGI server for production use.
"""

import os
import sys

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def main():
    try:
        from app import app
        print("🚀 Starting AI Hairstyle Service...")
        print("📍 Server will be available at: http://localhost:5001")
        print("🔧 Using Waitress WSGI server for Windows compatibility")

        # Use Waitress for Windows compatibility
        from waitress import serve
        serve(app, host='127.0.0.1', port=5001, threads=4)

    except ImportError as e:
        print(f"❌ Missing dependency: {e}")
        print("Please install required packages:")
        print("pip install -r requirements.txt")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Startup error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()
