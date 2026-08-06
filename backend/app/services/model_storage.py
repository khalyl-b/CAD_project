from __future__ import annotations

import tempfile
import uuid
from abc import ABC, abstractmethod
from collections.abc import Iterator
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import BinaryIO

from fastapi import UploadFile, status

from app.core.config import settings
from app.core.errors import raise_api_error

ALLOWED_MODEL_EXTENSIONS = {".glb", ".gltf"}
ALLOWED_MODEL_MIME_TYPES = {
    ".glb": {"model/gltf-binary", "application/octet-stream"},
    ".gltf": {
        "model/gltf+json",
        "application/json",
        "text/plain",
        "application/octet-stream",
    },
}
CHUNK_SIZE = 1024 * 1024


@dataclass(frozen=True)
class StoredFile:
    original_filename: str
    storage_filename: str
    locator: str
    mime_type: str
    size_bytes: int


class ModelStorage(ABC):
    """Storage boundary used by upload, download and deletion routes."""

    @abstractmethod
    async def save(self, upload: UploadFile) -> StoredFile:
        raise NotImplementedError

    @abstractmethod
    def iter_bytes(self, locator: str) -> Iterator[bytes]:
        raise NotImplementedError

    @abstractmethod
    def exists(self, locator: str) -> bool:
        raise NotImplementedError

    @abstractmethod
    def delete(self, locator: str) -> None:
        raise NotImplementedError


def _validated_upload_name(upload: UploadFile) -> tuple[str, str, str]:
    original_filename = Path(upload.filename or "").name
    extension = Path(original_filename).suffix.lower()

    if not original_filename or extension not in ALLOWED_MODEL_EXTENSIONS:
        raise_api_error(
            status.HTTP_400_BAD_REQUEST,
            "UNSUPPORTED_MODEL_FORMAT",
            "Only .glb and .gltf files are supported.",
        )

    supplied_mime = (upload.content_type or "application/octet-stream").lower()
    if supplied_mime not in ALLOWED_MODEL_MIME_TYPES[extension]:
        raise_api_error(
            status.HTTP_400_BAD_REQUEST,
            "MODEL_MIME_MISMATCH",
            "The uploaded file type does not match a GLB or glTF model.",
        )

    return original_filename, extension, supplied_mime


def _read_chunks(file: BinaryIO) -> Iterator[bytes]:
    while chunk := file.read(CHUNK_SIZE):
        yield chunk


class LocalModelStorage(ModelStorage):
    def __init__(self, upload_directory: str) -> None:
        self.root = Path(upload_directory).expanduser().resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def safe_path(self, locator: str) -> Path:
        candidate = Path(locator).expanduser().resolve()
        if candidate != self.root and self.root not in candidate.parents:
            raise_api_error(
                status.HTTP_500_INTERNAL_SERVER_ERROR,
                "INVALID_STORAGE_PATH",
                "The stored model path is invalid.",
            )
        return candidate

    async def save(self, upload: UploadFile) -> StoredFile:
        original_filename, extension, supplied_mime = _validated_upload_name(upload)
        storage_filename = f"{uuid.uuid4()}{extension}"
        destination = self.root / storage_filename
        total_bytes = 0

        try:
            with destination.open("xb") as output:
                while chunk := await upload.read(CHUNK_SIZE):
                    total_bytes += len(chunk)
                    if total_bytes > settings.max_upload_size_bytes:
                        raise_api_error(
                            status.HTTP_413_CONTENT_TOO_LARGE,
                            "MODEL_TOO_LARGE",
                            (
                                "Model exceeds the maximum upload size of "
                                f"{settings.max_upload_size_bytes // (1024 * 1024)} MB."
                            ),
                        )
                    output.write(chunk)
        except Exception:
            destination.unlink(missing_ok=True)
            raise
        finally:
            await upload.close()

        if total_bytes == 0:
            destination.unlink(missing_ok=True)
            raise_api_error(
                status.HTTP_400_BAD_REQUEST,
                "EMPTY_MODEL_FILE",
                "The uploaded model is empty.",
            )

        return StoredFile(
            original_filename=original_filename,
            storage_filename=storage_filename,
            locator=str(destination),
            mime_type=supplied_mime,
            size_bytes=total_bytes,
        )

    def iter_bytes(self, locator: str) -> Iterator[bytes]:
        path = self.safe_path(locator)
        if not path.is_file():
            raise_api_error(
                status.HTTP_404_NOT_FOUND,
                "MODEL_FILE_MISSING",
                "The model file is missing.",
            )
        with path.open("rb") as file:
            yield from _read_chunks(file)

    def exists(self, locator: str) -> bool:
        return self.safe_path(locator).is_file()

    def delete(self, locator: str) -> None:
        try:
            self.safe_path(locator).unlink(missing_ok=True)
        except OSError:
            return


class S3ModelStorage(ModelStorage):
    """S3-compatible storage for services such as Cloudflare R2 or AWS S3."""

    def __init__(self) -> None:
        try:
            import boto3
        except ImportError as exc:  # pragma: no cover - depends on selected deployment
            raise RuntimeError("boto3 is required when STORAGE_BACKEND=s3") from exc

        self.bucket = str(settings.s3_bucket)
        self.client = boto3.client(
            "s3",
            endpoint_url=settings.s3_endpoint,
            aws_access_key_id=settings.s3_access_key,
            aws_secret_access_key=settings.s3_secret_key,
            region_name=settings.s3_region,
            use_ssl=settings.s3_use_ssl,
        )

    async def save(self, upload: UploadFile) -> StoredFile:
        original_filename, extension, supplied_mime = _validated_upload_name(upload)
        storage_filename = f"models/{uuid.uuid4()}{extension}"
        total_bytes = 0

        try:
            with tempfile.SpooledTemporaryFile(max_size=8 * CHUNK_SIZE) as temporary:
                while chunk := await upload.read(CHUNK_SIZE):
                    total_bytes += len(chunk)
                    if total_bytes > settings.max_upload_size_bytes:
                        raise_api_error(
                            status.HTTP_413_CONTENT_TOO_LARGE,
                            "MODEL_TOO_LARGE",
                            (
                                "Model exceeds the maximum upload size of "
                                f"{settings.max_upload_size_bytes // (1024 * 1024)} MB."
                            ),
                        )
                    temporary.write(chunk)

                if total_bytes == 0:
                    raise_api_error(
                        status.HTTP_400_BAD_REQUEST,
                        "EMPTY_MODEL_FILE",
                        "The uploaded model is empty.",
                    )

                temporary.seek(0)
                self.client.upload_fileobj(
                    temporary,
                    self.bucket,
                    storage_filename,
                    ExtraArgs={"ContentType": supplied_mime},
                )
        finally:
            await upload.close()

        return StoredFile(
            original_filename=original_filename,
            storage_filename=Path(storage_filename).name,
            locator=storage_filename,
            mime_type=supplied_mime,
            size_bytes=total_bytes,
        )

    def iter_bytes(self, locator: str) -> Iterator[bytes]:
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=locator)
        except self.client.exceptions.NoSuchKey:
            raise_api_error(
                status.HTTP_404_NOT_FOUND,
                "MODEL_FILE_MISSING",
                "The model file is missing.",
            )

        body = response["Body"]
        try:
            for chunk in body.iter_chunks(chunk_size=CHUNK_SIZE):
                if chunk:
                    yield chunk
        finally:
            body.close()

    def exists(self, locator: str) -> bool:
        try:
            self.client.head_object(Bucket=self.bucket, Key=locator)
            return True
        except Exception:
            return False

    def delete(self, locator: str) -> None:
        try:
            self.client.delete_object(Bucket=self.bucket, Key=locator)
        except Exception:
            return


@lru_cache
def get_model_storage() -> ModelStorage:
    if settings.storage_backend == "s3":
        return S3ModelStorage()
    return LocalModelStorage(settings.upload_directory)


# Compatibility helpers retained for route and test readability.
async def save_model_upload(upload: UploadFile) -> tuple[str, str, str, str, int]:
    stored = await get_model_storage().save(upload)
    return (
        stored.original_filename,
        stored.storage_filename,
        stored.locator,
        stored.mime_type,
        stored.size_bytes,
    )


def model_file_exists(locator: str) -> bool:
    return get_model_storage().exists(locator)


def iter_stored_model(locator: str) -> Iterator[bytes]:
    return get_model_storage().iter_bytes(locator)


def delete_stored_model(locator: str) -> None:
    get_model_storage().delete(locator)


def safe_existing_path(locator: str) -> Path:
    """Local-only helper kept for backwards compatibility and diagnostics."""
    storage = get_model_storage()
    if not isinstance(storage, LocalModelStorage):
        raise_api_error(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "LOCAL_PATH_UNAVAILABLE",
            "This model is stored outside the local filesystem.",
        )
    return storage.safe_path(locator)
