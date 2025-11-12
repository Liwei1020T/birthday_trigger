from datetime import datetime, timedelta
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from itsdangerous import URLSafeSerializer, BadSignature, SignatureExpired

from .config import settings


security = HTTPBasic()


def get_basic_auth(credentials: HTTPBasicCredentials = Depends(security)) -> HTTPBasicCredentials:
    """Validate admin credentials using static username/password."""
    correct_username = secrets_compare(credentials.username, settings.admin_username)
    correct_password = secrets_compare(credentials.password, settings.admin_password)
    if not (correct_username and correct_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Basic"},
        )
    return credentials


def secrets_compare(a: str, b: str) -> bool:
    if len(a) != len(b):
        return False
    result = 0
    for x, y in zip(a.encode(), b.encode()):
        result |= x ^ y
    return result == 0


def get_token_serializer() -> URLSafeSerializer:
    return URLSafeSerializer(settings.rsvp_secret_key, salt="rsvp-token")


def create_rsvp_token(employee_id: str, month_key: str, expires_at: Optional[datetime] = None) -> str:
    payload = {
        "employee_id": employee_id,
        "month": month_key,
        "expires_at": (expires_at or (datetime.utcnow() + timedelta(hours=settings.rsvp_token_expiry_hours))).isoformat(),
    }
    return get_token_serializer().dumps(payload)


def decode_rsvp_token(token: str) -> dict:
    try:
        data = get_token_serializer().loads(token)
    except (BadSignature, SignatureExpired):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired token")

    expires_at = datetime.fromisoformat(data["expires_at"])
    if expires_at < datetime.utcnow():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Token expired")
    return data
