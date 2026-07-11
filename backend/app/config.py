from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict

from app.seed.constants import FIXTURE_SCAN_DOMAINS


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://cookiemnstr:cookiemnstr@localhost:5432/cookiemnstr"
    openrouter_api_key: str = ""
    openrouter_model: str = "openai/gpt-4o-mini"
    allowed_origins: str = "http://localhost:5434"
    admin_scan_key: str = ""
    domain: str = "localhost"
    api_port: int = 5433
    fixture_scan_base_url: str = ""

    @property
    def allowed_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]

    @property
    def scan_target_overrides(self) -> dict[str, str]:
        if not self.fixture_scan_base_url:
            return {}
        base = self.fixture_scan_base_url.rstrip("/")
        return {domain: f"{base}/{fixture_name}/" for domain, fixture_name in FIXTURE_SCAN_DOMAINS.items()}


@lru_cache
def get_settings() -> Settings:
    return Settings()
