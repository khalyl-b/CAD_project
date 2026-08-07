import json
import math
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator

MAX_DESIGN_NODES = 200
MAX_DESIGN_JSON_BYTES = 512 * 1024
MAX_ABS_COORDINATE = 1_000_000.0


class DesignTransform(BaseModel):
    position: list[float] = Field(default_factory=lambda: [0.0, 0.0, 0.0], min_length=3, max_length=3)
    rotation: list[float] = Field(default_factory=lambda: [0.0, 0.0, 0.0], min_length=3, max_length=3)
    scale: list[float] = Field(default_factory=lambda: [1.0, 1.0, 1.0], min_length=3, max_length=3)

    @field_validator("position", "rotation", "scale")
    @classmethod
    def validate_vector(cls, values: list[float], info):
        cleaned = [float(value) for value in values]
        if any(not math.isfinite(value) for value in cleaned):
            raise ValueError(f"{info.field_name} must contain finite values")
        if any(abs(value) > MAX_ABS_COORDINATE for value in cleaned):
            raise ValueError(f"{info.field_name} contains a value that is too large")
        if info.field_name == "scale" and any(value < 1e-6 for value in cleaned):
            raise ValueError("scale values must be positive")
        return cleaned


class DesignNode(BaseModel):
    id: str = Field(min_length=1, max_length=80, pattern=r"^[A-Za-z0-9_-]+$")
    name: str = Field(min_length=1, max_length=120)
    node_type: Literal["primitive", "boolean"]
    primitive_type: Literal["box", "cylinder", "sphere"] | None = None
    parameters: dict[str, float | int] = Field(default_factory=dict)
    operation: Literal["union", "difference"] | None = None
    left_id: str | None = Field(default=None, max_length=80)
    right_id: str | None = Field(default=None, max_length=80)
    transform: DesignTransform = Field(default_factory=DesignTransform)
    color: str = Field(default="#4f7cff", pattern=r"^#[0-9A-Fa-f]{6}$")
    visible: bool = True

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Node name must not be blank")
        return cleaned

    @model_validator(mode="after")
    def validate_node_definition(self):
        if self.node_type == "primitive":
            if self.primitive_type is None:
                raise ValueError("Primitive nodes require primitive_type")
            if self.operation is not None or self.left_id is not None or self.right_id is not None:
                raise ValueError("Primitive nodes cannot contain boolean references")

            allowed: dict[str, set[str]] = {
                "box": {"width", "height", "depth"},
                "cylinder": {"radius", "height", "segments"},
                "sphere": {"radius", "segments"},
            }
            required = allowed[self.primitive_type]
            if set(self.parameters) != required:
                raise ValueError(
                    f"{self.primitive_type} parameters must be exactly: {', '.join(sorted(required))}"
                )
            for key, raw_value in self.parameters.items():
                value = float(raw_value)
                if not math.isfinite(value) or value <= 0 or value > MAX_ABS_COORDINATE:
                    raise ValueError(f"Parameter {key} must be finite, greater than zero, and within limits")
            if "segments" in self.parameters:
                segments = int(self.parameters["segments"])
                if float(self.parameters["segments"]) != segments or not 8 <= segments <= 128:
                    raise ValueError("segments must be an integer from 8 to 128")
                self.parameters["segments"] = segments
        else:
            if self.primitive_type is not None or self.parameters:
                raise ValueError("Boolean nodes cannot contain primitive parameters")
            if self.operation is None or not self.left_id or not self.right_id:
                raise ValueError("Boolean nodes require an operation and two source nodes")
            if self.left_id == self.right_id:
                raise ValueError("Boolean source nodes must be different")
        return self


class DesignDocumentPayload(BaseModel):
    schema_version: Literal[1] = 1
    nodes: list[DesignNode] = Field(default_factory=list, max_length=MAX_DESIGN_NODES)

    @model_validator(mode="after")
    def validate_graph(self):
        node_ids = [node.id for node in self.nodes]
        if len(node_ids) != len(set(node_ids)):
            raise ValueError("Design node IDs must be unique")

        id_set = set(node_ids)
        dependencies: dict[str, list[str]] = {}
        for node in self.nodes:
            if node.node_type == "boolean":
                assert node.left_id is not None and node.right_id is not None
                if node.left_id not in id_set or node.right_id not in id_set:
                    raise ValueError("Boolean nodes must reference existing nodes")
                if node.left_id == node.id or node.right_id == node.id:
                    raise ValueError("A node cannot reference itself")
                dependencies[node.id] = [node.left_id, node.right_id]
            else:
                dependencies[node.id] = []

        visiting: set[str] = set()
        visited: set[str] = set()

        def visit(node_id: str) -> None:
            if node_id in visited:
                return
            if node_id in visiting:
                raise ValueError("The design operation graph contains a cycle")
            visiting.add(node_id)
            for dependency in dependencies[node_id]:
                visit(dependency)
            visiting.remove(node_id)
            visited.add(node_id)

        for node_id in node_ids:
            visit(node_id)

        encoded = json.dumps(self.model_dump(mode="json"), separators=(",", ":")).encode("utf-8")
        if len(encoded) > MAX_DESIGN_JSON_BYTES:
            raise ValueError("The design document is too large")
        return self


class DesignSaveRequest(BaseModel):
    expected_revision: int = Field(ge=0)
    document: DesignDocumentPayload


class DesignResponse(BaseModel):
    project_id: UUID
    revision: int
    document: DesignDocumentPayload
    updated_at: datetime | None
