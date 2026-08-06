import hashlib
import re
import secrets
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote
from uuid import UUID

from fastapi import APIRouter, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.dependencies import CurrentUser, DbSession
from app.core.errors import raise_api_error
from app.models.project import Project
from app.models.share_link import ShareLink
from app.schemas.share import (
    ShareLinkCreate,
    ShareLinkCreatedResponse,
    ShareLinkResponse,
    SharedProjectResponse,
)
from app.services.model_storage import iter_stored_model, model_file_exists

router = APIRouter()
TOKEN_PATTERN = re.compile(r"^[A-Za-z0-9_-]{32,200}$")


def hash_share_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def get_owned_project(project_id: UUID, user_id: UUID, db: DbSession) -> Project:
    project = db.scalar(
        select(Project).where(Project.id == project_id, Project.owner_id == user_id)
    )
    if project is None:
        raise_api_error(404, "PROJECT_NOT_FOUND", "The requested project does not exist.")
    return project


def get_owned_share_link(share_link_id: UUID, user_id: UUID, db: DbSession) -> ShareLink:
    share_link = db.scalar(
        select(ShareLink)
        .join(Project, ShareLink.project_id == Project.id)
        .where(ShareLink.id == share_link_id, Project.owner_id == user_id)
    )
    if share_link is None:
        raise_api_error(404, "SHARE_LINK_NOT_FOUND", "The share link does not exist.")
    return share_link


def get_active_share_link(token: str, db: DbSession) -> ShareLink:
    if not TOKEN_PATTERN.fullmatch(token):
        raise_api_error(
            404,
            "SHARE_LINK_UNAVAILABLE",
            "This review link is invalid, expired or has been revoked.",
        )

    share_link = db.scalar(
        select(ShareLink)
        .options(
            selectinload(ShareLink.project).selectinload(Project.model_files),
            selectinload(ShareLink.project).selectinload(Project.issues),
        )
        .where(ShareLink.token_hash == hash_share_token(token))
    )
    if share_link is None or not share_link.is_active:
        raise_api_error(
            404,
            "SHARE_LINK_UNAVAILABLE",
            "This review link is invalid, expired or has been revoked.",
        )
    return share_link


@router.post(
    "/projects/{project_id}/share-links",
    response_model=ShareLinkCreatedResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a read-only share link",
)
def create_share_link(
    project_id: UUID,
    payload: ShareLinkCreate,
    current_user: CurrentUser,
    db: DbSession,
) -> ShareLinkCreatedResponse:
    get_owned_project(project_id, current_user.id, db)

    raw_token = secrets.token_urlsafe(32)
    share_link = ShareLink(
        project_id=project_id,
        token_hash=hash_share_token(raw_token),
        created_by=current_user.id,
        expires_at=payload.expires_at,
    )
    db.add(share_link)
    db.commit()
    db.refresh(share_link)

    return ShareLinkCreatedResponse(
        id=share_link.id,
        project_id=share_link.project_id,
        expires_at=share_link.expires_at,
        revoked_at=share_link.revoked_at,
        created_at=share_link.created_at,
        is_active=share_link.is_active,
        token=raw_token,
        path=f"/shared/{raw_token}",
    )


@router.get(
    "/projects/{project_id}/share-links",
    response_model=list[ShareLinkResponse],
    summary="List project share links",
)
def list_share_links(
    project_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> list[ShareLink]:
    get_owned_project(project_id, current_user.id, db)
    return list(
        db.scalars(
            select(ShareLink)
            .where(ShareLink.project_id == project_id)
            .order_by(ShareLink.created_at.desc())
        ).all()
    )


@router.delete(
    "/share-links/{share_link_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Revoke a share link",
)
def revoke_share_link(
    share_link_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Response:
    share_link = get_owned_share_link(share_link_id, current_user.id, db)
    if share_link.revoked_at is None:
        share_link.revoked_at = datetime.now(timezone.utc)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/shared/{token}",
    response_model=SharedProjectResponse,
    summary="Open a read-only shared project",
)
def get_shared_project(token: str, db: DbSession) -> SharedProjectResponse:
    share_link = get_active_share_link(token, db)
    project = share_link.project
    return SharedProjectResponse(
        project=project,
        model=project.model,
        issues=list(project.issues),
        expires_at=share_link.expires_at,
    )


@router.get(
    "/shared/{token}/model",
    summary="Download the model for a shared project",
)
def get_shared_model(token: str, db: DbSession) -> StreamingResponse:
    share_link = get_active_share_link(token, db)
    model = share_link.project.model
    if model is None:
        raise_api_error(404, "MODEL_NOT_FOUND", "This shared project has no model.")

    if not model_file_exists(model.file_path):
        raise_api_error(404, "MODEL_FILE_MISSING", "The shared model file is unavailable.")

    safe_name = Path(model.original_filename).name
    return StreamingResponse(
        iter_stored_model(model.file_path),
        media_type=model.mime_type,
        headers={
            "Cache-Control": "private, no-store",
            "Content-Disposition": f"attachment; filename*=UTF-8''{quote(safe_name)}",
            "Content-Length": str(model.file_size_bytes),
        },
    )
