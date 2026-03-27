from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    DATABASE_URL: str = "postgresql://tartip:tartip_secret@localhost:5432/tartip"
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    BOT_SERVICE_URL: str = "http://bot:8001"


settings = Settings()
