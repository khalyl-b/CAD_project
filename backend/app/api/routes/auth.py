from fastapi import APIRouter, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.dependencies import CurrentUser, DbSession
from app.core.errors import raise_api_error
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import TokenResponse, UserLogin, UserRegister, UserResponse

router = APIRouter()


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a user",
)
def register_user(payload: UserRegister, db: DbSession) -> User:
    normalised_email = payload.email.lower()
    existing_user = db.scalar(select(User).where(User.email == normalised_email))
    if existing_user is not None:
        raise_api_error(
            status.HTTP_409_CONFLICT,
            "ACCOUNT_EXISTS",
            "An account already exists for this email address.",
        )

    user = User(
        email=normalised_email,
        display_name=payload.display_name,
        password_hash=hash_password(payload.password),
    )
    db.add(user)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise_api_error(
            status.HTTP_409_CONFLICT,
            "ACCOUNT_EXISTS",
            "An account already exists for this email address.",
        )

    db.refresh(user)
    return user


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Log in and receive an access token",
)
def login(payload: UserLogin, db: DbSession) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise_api_error(
            status.HTTP_401_UNAUTHORIZED,
            "INVALID_CREDENTIALS",
            "Incorrect email address or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return TokenResponse(access_token=create_access_token(user.id))


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Return the authenticated user",
)
def get_me(current_user: CurrentUser) -> User:
    return current_user
