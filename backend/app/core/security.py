from datetime import UTC, datetime, timedelta
from uuid import UUID

import jwt

from app.core.config import settings

try:
    from pwdlib import PasswordHash

    password_hasher = PasswordHash.recommended()

    def hash_password(password: str) -> str:
        return password_hasher.hash(password)

    def verify_password(password: str, password_hash: str) -> bool:
        try:
            return password_hasher.verify(password, password_hash)
        except Exception:
            # An unrecognised or malformed stored hash must fail closed.
            return False

except ImportError:  # pragma: no cover - local test-environment fallback
    from argon2 import PasswordHasher
    from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

    fallback_hasher = PasswordHasher()

    def hash_password(password: str) -> str:
        return fallback_hasher.hash(password)

    def verify_password(password: str, password_hash: str) -> bool:
        try:
            return fallback_hasher.verify(password_hash, password)
        except (VerifyMismatchError, VerificationError, InvalidHashError):
            return False


def create_access_token(user_id: UUID) -> str:
    now = datetime.now(UTC)
    expires_at = now + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": expires_at,
        "type": "access",
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> UUID:
    payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    if payload.get("type") != "access":
        raise jwt.InvalidTokenError("Unexpected token type")

    subject = payload.get("sub")
    if not subject:
        raise jwt.InvalidTokenError("Token subject is missing")

    try:
        return UUID(subject)
    except ValueError as exc:
        raise jwt.InvalidTokenError("Token subject is invalid") from exc
