from typing import NoReturn

from fastapi import HTTPException


def raise_api_error(
    status_code: int,
    code: str,
    message: str,
    *,
    headers: dict[str, str] | None = None,
) -> NoReturn:
    """Raise an API error with a stable machine code and clear user message."""
    raise HTTPException(
        status_code=status_code,
        detail={"code": code, "message": message},
        headers=headers,
    )
