from functools import lru_cache
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    jwt_secret: str = Field(min_length=32)
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=60, gt=0, le=1440)
    upload_directory: str = "uploads"
    max_upload_size_bytes: int = Field(default=50 * 1024 * 1024, gt=0)
    frontend_url: str = "http://localhost:5173"

    storage_backend: Literal["local", "s3"] = "local"
    s3_endpoint: str | None = None
    s3_bucket: str | None = None
    s3_access_key: str | None = None
    s3_secret_key: str | None = None
    s3_region: str = "auto"
    s3_use_ssl: bool = True

    model_config = SettingsConfigDict(
        env_file=("../.env", ".env"),
        case_sensitive=False,
        extra="ignore",
    )

    @model_validator(mode="after")
    def validate_storage_settings(self) -> "Settings":
        if self.storage_backend == "s3":
            missing = [
                name
                for name, value in {
                    "S3_ENDPOINT": self.s3_endpoint,
                    "S3_BUCKET": self.s3_bucket,
                    "S3_ACCESS_KEY": self.s3_access_key,
                    "S3_SECRET_KEY": self.s3_secret_key,
                }.items()
                if not value
            ]
            if missing:
                raise ValueError(
                    "S3 storage is selected but these settings are missing: "
                    + ", ".join(missing)
                )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
