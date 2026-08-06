import math
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

IssueStatus = Literal["open", "in_review", "resolved"]
IssuePriority = Literal["low", "medium", "high", "critical"]


class Vector3(BaseModel):
    x: float
    y: float
    z: float

    @model_validator(mode="after")
    def validate_finite_values(self) -> "Vector3":
        if not all(math.isfinite(value) for value in (self.x, self.y, self.z)):
            raise ValueError("Coordinates must be finite numbers")
        return self


class CameraState(BaseModel):
    position: tuple[float, float, float]
    target: tuple[float, float, float]

    @model_validator(mode="after")
    def validate_finite_values(self) -> "CameraState":
        values = (*self.position, *self.target)
        if not all(math.isfinite(value) for value in values):
            raise ValueError("Camera coordinates must be finite numbers")
        return self


class IssueCreate(BaseModel):
    model_file_id: UUID
    title: str = Field(min_length=1, max_length=220)
    description: str | None = Field(default=None, max_length=8000)
    priority: IssuePriority = "medium"
    component_path: str | None = Field(default=None, max_length=1200)
    component_name: str | None = Field(default=None, max_length=255)
    position: Vector3
    normal: Vector3 | None = None
    camera: CameraState | None = None

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Issue title must not be blank")
        return cleaned

    @field_validator("description", "component_path", "component_name")
    @classmethod
    def clean_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class IssueUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=220)
    description: str | None = Field(default=None, max_length=8000)
    status: IssueStatus | None = None
    priority: IssuePriority | None = None

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Issue title must not be blank")
        return cleaned

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class IssueResponse(BaseModel):
    id: UUID
    project_id: UUID
    model_file_id: UUID
    author_id: UUID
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
