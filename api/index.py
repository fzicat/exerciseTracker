"""
Vercel serverless function entry point for FastAPI.
Uses Mangum to adapt ASGI to serverless.
"""
import sys
from pathlib import Path

# Add backend directory to Python path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

# Import the FastAPI app
from api.index import app
from mangum import Mangum

# Create the Mangum handler for Vercel
handler = Mangum(app, lifespan="off")
