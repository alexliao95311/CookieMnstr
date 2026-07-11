from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://cookiemnstr:cookiemnstr@localhost:5432/cookiemnstr"
    openrouter_api_key: str = ""
    openrouter_model: str = "openai/gpt-4o-mini"
    allowed_origins: str = "http://localhost:5434"
    admin_scan_key: str = ""
    domain: str = "localhost"
    api_port: int = 5433

    @property
    def allowed_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
