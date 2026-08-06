import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

ALLOWED_MODEL_EXTENSIONS = {".glb", ".gltf"}
CHUNK_SIZE = 1024 * 1024


def get_upload_root() -> Path:
    root = Path(settings.upload_directory).expanduser()
    root.mkdir(parents=True, exist_ok=True)
    return root.resolve()


def safe_existing_path(file_path: str) -> Path:
    root = get_upload_root()
    candidate = Path(file_path).resolve()
    if candidate != root and root not in candidate.parents:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Stored model path is invalid",
        )
    return candidate


async def save_model_upload(upload: UploadFile) -> tuple[str, str, str, str, int]:
    original_filename = Path(upload.filename or "").name
    extension = Path(original_filename).suffix.lower()

    if not original_filename or extension not in ALLOWED_MODEL_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .glb and .gltf files are supported",
        )

    storage_filename = f"{uuid.uuid4()}{extension}"
    destination = get_upload_root() / storage_filename
    total_bytes = 0

    try:
        with destination.open("xb") as output:
            while chunk := await upload.read(CHUNK_SIZE):
                total_bytes += len(chunk)
                if total_bytes > settings.max_upload_size_bytes:
                    raise HTTPException(
                        status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                        detail=(
                            "Model exceeds the maximum upload size of "
                            f"{settings.max_upload_size_bytes // (1024 * 1024)} MB"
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
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded model is empty",
        )

    mime_type = upload.content_type or "application/octet-stream"
    return original_filename, storage_filename, str(destination), mime_type, total_bytes


def delete_stored_model(file_path: str) -> None:
    try:
        safe_existing_path(file_path).unlink(missing_ok=True)
    except OSError:
        # Database deletion must not fail only because a local file is already missing
        # or cannot be removed. Missing-file requests are handled by the download route.
        return
