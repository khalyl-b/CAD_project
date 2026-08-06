from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

ModelUnit = Literal["millimetres", "centimetres", "metres", "inches"]
UNIT_SCALE_TO_METRES: dict[str, float] = {
    "millimetres": 0.001,
    "centimetres": 0.01,
    "metres": 1.0,
    "inches": 0.0254,
}


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=4000)
    model_unit: ModelUnit = "millimetres"

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Project name must not be blank")
        return cleaned

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=4000)
    model_unit: ModelUnit | None = None

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Project name cannot be null")
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Project name must not be blank")
        return cleaned

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ModelFileResponse(BaseModel):
    id: UUID
    project_id: UUID
    original_filename: str
    mime_type: str
    file_size_bytes: int
    version_number: int
    uploaded_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProjectResponse(BaseModel):
    id: UUID
    name: str
    description: str | None
    model_unit: ModelUnit
    unit_scale_to_metres: float
    created_at: datetime
    updated_at: datetime
    model: ModelFileResponse | None
    issue_count: int

    model_config = ConfigDict(from_attributes=True)
