from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(".env", "../.env.local"), extra="ignore")
    app_name: str = "LearnSpace API"
    environment: str = "development"
    frontend_url: str = "http://localhost:3000"
    database_url: str = "postgresql+asyncpg://learnspace:learnspace@localhost:5432/learnspace"
    redis_url: str = "redis://localhost:6379/0"
    inline_jobs: bool = False
    session_secret: str = "development-only-change-me"
    access_token_minutes: int = 20
    refresh_token_days: int = 14
    openai_api_key: str | None = None
    openai_model: str = "gpt-5.4-nano"
    google_client_id: str | None = None
    google_client_secret: str | None = None
    youtube_api_key: str | None = None
    youtube_use_data_api: bool = False
    s3_endpoint_url: str = "http://localhost:9000"
    s3_access_key: str = "learnspace"
    s3_secret_key: str = "learnspace-secret"
    s3_bucket: str = "learnspace-evidence"
    mail_from: str = "hello@learnspace.local"
    smtp_host: str = "localhost"
    smtp_port: int = 1025

@lru_cache
def get_settings() -> Settings:
    return Settings()
