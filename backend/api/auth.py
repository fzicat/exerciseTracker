"""
Google OAuth authentication for the Exercise Logger API.
Verifies Google ID tokens and restricts access to allowed users.
"""

import os
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from google.oauth2 import id_token
from google.auth.transport import requests

# Google Client ID from environment
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID")
ALLOWED_USER_EMAIL = os.environ.get("ALLOWED_USER_EMAIL")

# HTTP Bearer token scheme
security = HTTPBearer()


class UserInfo:
    """Authenticated user information from Google ID token."""

    def __init__(self, email: str, name: str, picture: str, sub: str):
        self.email = email
        self.name = name
        self.picture = picture
        self.sub = sub  # Google user ID


def verify_google_token(token: str) -> Optional[dict]:
    """
    Verify a Google ID token and return the decoded payload.

    Args:
        token: Google ID token string

    Returns:
        Decoded token payload if valid, None otherwise
    """
    try:
        # Verify the token with Google
        idinfo = id_token.verify_oauth2_token(
            token,
            requests.Request(),
            GOOGLE_CLIENT_ID
        )

        # Check issuer
        if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
            return None

        return idinfo

    except ValueError as e:
        # Invalid token
        print(f"Token verification failed: {e}")
        return None


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> UserInfo:
    """
    FastAPI dependency to get the current authenticated user.

    Verifies the Bearer token and checks if the user is allowed.

    Args:
        credentials: HTTP Authorization header with Bearer token

    Returns:
        UserInfo object for the authenticated user

    Raises:
        HTTPException: 401 if token is invalid, 403 if user not allowed
    """
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="GOOGLE_CLIENT_ID not configured"
        )

    token = credentials.credentials

    # Verify token with Google
    payload = verify_google_token(token)

    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    email = payload.get("email", "")

    # Check if user is allowed
    if ALLOWED_USER_EMAIL and email.lower() != ALLOWED_USER_EMAIL.lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. You are not authorized to use this application."
        )

    return UserInfo(
        email=email,
        name=payload.get("name", ""),
        picture=payload.get("picture", ""),
        sub=payload.get("sub", "")
    )
