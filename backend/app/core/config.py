from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIR / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment variables and backend/.env."""

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE) if ENV_FILE.exists() else None,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "RePlate AI API"
    api_prefix: str = "/api/v1"
    mongodb_uri: str = (
        "mongodb+srv://rahangdaleharshita08_db_user:<db_password>@cluster0.h8qcv00.mongodb.net/"
        "?retryWrites=true&w=majority&appName=Cluster0"
    )
    mongodb_db_name: str = "replate_ai"
    jwt_secret: str = "replate-dev-secret-change-in-production-9f8e7d6c5b4a3210"
    jwt_expires_minutes: int = 120
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    seed_demo_data: bool = True
    port: int = 8000

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def has_placeholder_password(self) -> bool:
        return "<db_password>" in self.mongodb_uri


@lru_cache
def get_settings() -> Settings:
    return Settings()
