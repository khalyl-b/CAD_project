from uuid import UUID

from fastapi import APIRouter, Response, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.dependencies import CurrentUser, DbSession
from app.core.errors import raise_api_error
from app.models.project import Project
from app.schemas.project import (
    UNIT_SCALE_TO_METRES,
    ProjectCreate,
    ProjectResponse,
    ProjectUpdate,
)
from app.services.model_storage import delete_stored_model

router = APIRouter()


def project_query():
    return select(Project).options(selectinload(Project.model_files), selectinload(Project.issues))


def get_owned_project(project_id: UUID, user_id: UUID, db: DbSession) -> Project:
    project = db.scalar(
        project_query().where(Project.id == project_id, Project.owner_id == user_id)
    )
    if project is None:
        raise_api_error(
            status.HTTP_404_NOT_FOUND,
            "PROJECT_NOT_FOUND",
            "The requested project does not exist.",
        )
    return project


@router.get("", response_model=list[ProjectResponse], summary="List owned projects")
def list_projects(current_user: CurrentUser, db: DbSession) -> list[Project]:
    return list(
        db.scalars(
            project_query()
            .where(Project.owner_id == current_user.id)
            .order_by(Project.created_at.desc())
        ).all()
    )


@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a project",
)
def create_project(
    payload: ProjectCreate,
    current_user: CurrentUser,
    db: DbSession,
) -> Project:
    project = Project(
        owner_id=current_user.id,
        name=payload.name,
        description=payload.description,
        model_unit=payload.model_unit,
        unit_scale_to_metres=UNIT_SCALE_TO_METRES[payload.model_unit],
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("/{project_id}", response_model=ProjectResponse, summary="Get a project")
def get_project(
    project_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Project:
    return get_owned_project(project_id, current_user.id, db)


@router.patch("/{project_id}", response_model=ProjectResponse, summary="Update a project")
def update_project(
    project_id: UUID,
    payload: ProjectUpdate,
    current_user: CurrentUser,
    db: DbSession,
) -> Project:
    project = get_owned_project(project_id, current_user.id, db)
    changes = payload.model_dump(exclude_unset=True)
    if "model_unit" in changes:
        project.model_unit = changes.pop("model_unit")
        project.unit_scale_to_metres = UNIT_SCALE_TO_METRES[project.model_unit]
    for field, value in changes.items():
        setattr(project, field, value)
    db.commit()
    db.refresh(project)
    return get_owned_project(project.id, current_user.id, db)


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a project",
)
def delete_project(
    project_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Response:
    project = get_owned_project(project_id, current_user.id, db)
    stored_paths = [model.file_path for model in project.model_files]
    db.delete(project)
    db.commit()
    for file_path in stored_paths:
        delete_stored_model(file_path)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
