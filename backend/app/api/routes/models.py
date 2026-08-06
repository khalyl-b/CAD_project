from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, File, HTTPException, Response, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.dependencies import CurrentUser, DbSession
from app.models.model_file import ModelFile
from app.models.project import Project
from app.schemas.project import ModelFileResponse
from app.services.model_storage import (
    delete_stored_model,
    safe_existing_path,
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
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found",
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
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )
    if project.model_files:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This project already has a model",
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
) -> FileResponse:
    model = get_owned_model(model_id, current_user.id, db)
    file_path = safe_existing_path(model.file_path)
    if not file_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model file is missing",
        )
    return FileResponse(
        path=file_path,
        media_type=model.mime_type,
        filename=Path(model.original_filename).name,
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
