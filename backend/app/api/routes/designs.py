from uuid import UUID

from fastapi import APIRouter, status
from sqlalchemy import select

from app.api.dependencies import CurrentUser, DbSession
from app.core.errors import raise_api_error
from app.models.design_document import DesignDocument
from app.models.project import Project
from app.schemas.design import DesignDocumentPayload, DesignResponse, DesignSaveRequest

router = APIRouter()


def get_owned_project(project_id: UUID, user_id: UUID, db: DbSession) -> Project:
    project = db.scalar(
        select(Project).where(Project.id == project_id, Project.owner_id == user_id)
    )
    if project is None:
        raise_api_error(
            status.HTTP_404_NOT_FOUND,
            "PROJECT_NOT_FOUND",
            "The requested project does not exist.",
        )
    return project


@router.get(
    "/projects/{project_id}/design",
    response_model=DesignResponse,
    summary="Get the editable design document",
)
def get_design(
    project_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> DesignResponse:
    get_owned_project(project_id, current_user.id, db)
    design = db.scalar(select(DesignDocument).where(DesignDocument.project_id == project_id))
    if design is None:
        return DesignResponse(
            project_id=project_id,
            revision=0,
            document=DesignDocumentPayload(),
            updated_at=None,
        )
    return DesignResponse(
        project_id=project_id,
        revision=design.revision,
        document=DesignDocumentPayload.model_validate(design.document),
        updated_at=design.updated_at,
    )


@router.put(
    "/projects/{project_id}/design",
    response_model=DesignResponse,
    summary="Save the editable design document",
)
def save_design(
    project_id: UUID,
    payload: DesignSaveRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> DesignResponse:
    get_owned_project(project_id, current_user.id, db)
    design = db.scalar(select(DesignDocument).where(DesignDocument.project_id == project_id))

    if design is None:
        if payload.expected_revision != 0:
            raise_api_error(
                status.HTTP_409_CONFLICT,
                "DESIGN_REVISION_CONFLICT",
                "The design changed elsewhere. Reload it before saving.",
            )
        design = DesignDocument(
            project_id=project_id,
            document=payload.document.model_dump(mode="json"),
            revision=1,
        )
        db.add(design)
    else:
        if design.revision != payload.expected_revision:
            raise_api_error(
                status.HTTP_409_CONFLICT,
                "DESIGN_REVISION_CONFLICT",
                "The design changed elsewhere. Reload it before saving.",
            )
        design.document = payload.document.model_dump(mode="json")
        design.revision += 1

    db.commit()
    db.refresh(design)
    return DesignResponse(
        project_id=project_id,
        revision=design.revision,
        document=DesignDocumentPayload.model_validate(design.document),
        updated_at=design.updated_at,
    )
