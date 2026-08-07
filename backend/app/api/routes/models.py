from pathlib import Path
from urllib.parse import quote
from uuid import UUID

from fastapi import APIRouter, File, Response, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.dependencies import CurrentUser, DbSession
from app.core.errors import raise_api_error
from app.models.model_file import ModelFile
from app.models.project import Project
from app.schemas.project import ModelFileResponse
from app.services.model_storage import (
    delete_stored_model,
    iter_stored_model,
    model_file_exists,
    save_model_upload,
)

router = APIRouter()


def get_owned_model(model_id: UUID, user_id: UUID, db: DbSession) -> ModelFile:
    model = db.scalar(
        select(ModelFile)
        .join(Project)
        .where(ModelFile.id == model_id, Project.owner_id == user_id)
    )
    if model is None:
        raise_api_error(
            status.HTTP_404_NOT_FOUND,
            "MODEL_NOT_FOUND",
            "The requested model does not exist.",
        )
    return model


@router.post(
    "/projects/{project_id}/models",
    response_model=ModelFileResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a GLB or glTF model",
)
async def upload_model(
    project_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
    file: UploadFile = File(...),
) -> ModelFile:
    project = db.scalar(
        select(Project)
        .options(selectinload(Project.model_files))
        .where(Project.id == project_id, Project.owner_id == current_user.id)
    )
    if project is None:
        raise_api_error(
            status.HTTP_404_NOT_FOUND,
            "PROJECT_NOT_FOUND",
            "The requested project does not exist.",
        )
    if project.model_files:
        raise_api_error(
            status.HTTP_409_CONFLICT,
            "MODEL_ALREADY_EXISTS",
            "This project already has a model.",
        )

    (
        original_filename,
        storage_filename,
        file_path,
        mime_type,
        file_size,
    ) = await save_model_upload(file)
    model = ModelFile(
        project_id=project.id,
        original_filename=original_filename,
        storage_filename=storage_filename,
        file_path=file_path,
        mime_type=mime_type,
        file_size_bytes=file_size,
        version_number=1,
    )
    db.add(model)
    try:
        db.commit()
    except Exception:
        db.rollback()
        delete_stored_model(file_path)
        raise
    db.refresh(model)
    return model


@router.put(
    "/projects/{project_id}/models",
    response_model=ModelFileResponse,
    summary="Replace the current model with a new GLB or glTF model",
)
async def replace_model(
    project_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
    file: UploadFile = File(...),
) -> ModelFile:
    project = db.scalar(
        select(Project)
        .options(selectinload(Project.model_files), selectinload(Project.issues))
        .where(Project.id == project_id, Project.owner_id == current_user.id)
    )
    if project is None:
        raise_api_error(
            status.HTTP_404_NOT_FOUND,
            "PROJECT_NOT_FOUND",
            "The requested project does not exist.",
        )

    previous_models = list(project.model_files)
    previous_paths = [model.file_path for model in previous_models]
    next_version = max((model.version_number for model in previous_models), default=0) + 1

    (
        original_filename,
        storage_filename,
        file_path,
        mime_type,
        file_size,
    ) = await save_model_upload(file)

    for model in previous_models:
        db.delete(model)

    replacement = ModelFile(
        project_id=project.id,
        original_filename=original_filename,
        storage_filename=storage_filename,
        file_path=file_path,
        mime_type=mime_type,
        file_size_bytes=file_size,
        version_number=next_version,
    )
    db.add(replacement)
    try:
        db.commit()
    except Exception:
        db.rollback()
        delete_stored_model(file_path)
        raise

    for previous_path in previous_paths:
        delete_stored_model(previous_path)

    db.refresh(replacement)
    return replacement


@router.get("/models/{model_id}", response_model=ModelFileResponse, summary="Get model details")
def get_model(
    model_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> ModelFile:
    return get_owned_model(model_id, current_user.id, db)


@router.get("/models/{model_id}/file", summary="Download a model file")
def get_model_file(
    model_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> StreamingResponse:
    model = get_owned_model(model_id, current_user.id, db)
    if not model_file_exists(model.file_path):
        raise_api_error(
            status.HTTP_404_NOT_FOUND,
            "MODEL_FILE_MISSING",
            "The model file is missing.",
        )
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


@router.delete(
    "/models/{model_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a model",
)
def delete_model(
    model_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Response:
    model = get_owned_model(model_id, current_user.id, db)
    file_path = model.file_path
    db.delete(model)
    db.commit()
    delete_stored_model(file_path)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
