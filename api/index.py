"""
Vercel serverless function entry point for FastAPI.
Uses Mangum to adapt ASGI to serverless.
"""
import sys
from pathlib import Path

# Add backend directory to Python path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

# Import the FastAPI app from backend
from backend.api.index import app

# For Vercel, we can export the app directly as it supports ASGI
# Vercel will automatically wrap it with the proper handler
