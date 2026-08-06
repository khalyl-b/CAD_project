from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Response, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.dependencies import CurrentUser, DbSession
from app.core.errors import raise_api_error
from app.models.issue import Issue
from app.models.model_file import ModelFile
from app.models.project import Project
from app.schemas.issue import IssueCreate, IssueResponse, IssueUpdate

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


def get_owned_issue(issue_id: UUID, user_id: UUID, db: DbSession) -> Issue:
    issue = db.scalar(
        select(Issue)
        .join(Project, Issue.project_id == Project.id)
        .options(selectinload(Issue.author))
        .where(Issue.id == issue_id, Project.owner_id == user_id)
    )
    if issue is None:
        raise_api_error(
            status.HTTP_404_NOT_FOUND,
            "ISSUE_NOT_FOUND",
            "The requested issue does not exist.",
        )
    return issue


@router.get(
    "/projects/{project_id}/issues",
    response_model=list[IssueResponse],
    summary="List project issues",
)
def list_project_issues(
    project_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> list[Issue]:
    get_owned_project(project_id, current_user.id, db)
    return list(
        db.scalars(
            select(Issue)
            .where(Issue.project_id == project_id)
            .order_by(Issue.created_at.asc(), Issue.id.asc())
        ).all()
    )


@router.post(
    "/projects/{project_id}/issues",
    response_model=IssueResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a spatial issue",
)
def create_issue(
    project_id: UUID,
    payload: IssueCreate,
    current_user: CurrentUser,
    db: DbSession,
) -> Issue:
    get_owned_project(project_id, current_user.id, db)
    model_file = db.scalar(
        select(ModelFile).where(
            ModelFile.id == payload.model_file_id,
            ModelFile.project_id == project_id,
        )
    )
    if model_file is None:
        raise_api_error(
            status.HTTP_400_BAD_REQUEST,
            "MODEL_PROJECT_MISMATCH",
            "The selected model does not belong to this project.",
        )

    issue = Issue(
        project_id=project_id,
        model_file_id=payload.model_file_id,
        author_id=current_user.id,
        title=payload.title,
        description=payload.description,
        priority=payload.priority,
        status="open",
        component_path=payload.component_path,
        component_name=payload.component_name,
        position_x=payload.position.x,
        position_y=payload.position.y,
        position_z=payload.position.z,
        normal_x=payload.normal.x if payload.normal else None,
        normal_y=payload.normal.y if payload.normal else None,
        normal_z=payload.normal.z if payload.normal else None,
        camera_position=list(payload.camera.position) if payload.camera else None,
        camera_target=list(payload.camera.target) if payload.camera else None,
    )
    db.add(issue)
    db.commit()
    db.refresh(issue)
    return issue


@router.get(
    "/issues/{issue_id}",
    response_model=IssueResponse,
    summary="Get an issue",
)
def get_issue(
    issue_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Issue:
    return get_owned_issue(issue_id, current_user.id, db)


@router.patch(
    "/issues/{issue_id}",
    response_model=IssueResponse,
    summary="Update an issue",
)
def update_issue(
    issue_id: UUID,
    payload: IssueUpdate,
    current_user: CurrentUser,
    db: DbSession,
) -> Issue:
    issue = get_owned_issue(issue_id, current_user.id, db)
    changes = payload.model_dump(exclude_unset=True)

    previous_status = issue.status
    for field, value in changes.items():
        setattr(issue, field, value)

    if "status" in changes:
        if issue.status == "resolved" and previous_status != "resolved":
            issue.resolved_at = datetime.now(timezone.utc)
        elif issue.status != "resolved":
            issue.resolved_at = None

    db.commit()
    db.refresh(issue)
    return issue


@router.delete(
    "/issues/{issue_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an issue",
)
def delete_issue(
    issue_id: UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Response:
    issue = get_owned_issue(issue_id, current_user.id, db)
    db.delete(issue)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
