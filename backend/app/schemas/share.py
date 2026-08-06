from datetime import datetime, timezone
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.issue import IssuePriority, IssueStatus, Vector3, CameraState
from app.schemas.project import ModelFileResponse, ModelUnit


class ShareLinkCreate(BaseModel):
    expires_at: datetime | None = None

    @field_validator("expires_at")
    @classmethod
    def validate_expiry(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        if value <= datetime.now(timezone.utc):
            raise ValueError("The expiry time must be in the future")
        return value


class ShareLinkResponse(BaseModel):
    id: UUID
    project_id: UUID
    expires_at: datetime | None
    revoked_at: datetime | None
    created_at: datetime
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class ShareLinkCreatedResponse(ShareLinkResponse):
    token: str = Field(min_length=32)
    path: str


class PublicProjectResponse(BaseModel):
    id: UUID
    name: str
    description: str | None
    model_unit: ModelUnit
    unit_scale_to_metres: float
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PublicIssueResponse(BaseModel):
    id: UUID
    project_id: UUID
    model_file_id: UUID
    title: str
    description: str | None
    status: IssueStatus
    priority: IssuePriority
    component_path: str | None
    component_name: str | None
    position: Vector3
    normal: Vector3 | None
    camera: CameraState | None
    created_at: datetime
    updated_at: datetime
    resolved_at: datetime | None

    model_config = ConfigDict(from_attributes=True)


class SharedProjectResponse(BaseModel):
    project: PublicProjectResponse
    model: ModelFileResponse | None
    issues: list[PublicIssueResponse]
    expires_at: datetime | None
