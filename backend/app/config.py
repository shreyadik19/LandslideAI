import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    app_name: str = os.getenv("APP_NAME", "LandslideAI")
    environment: str = os.getenv("ENVIRONMENT", "development")
    database_url: str = os.getenv("DATABASE_URL", "")
    if not database_url:
        raise RuntimeError(
            "DATABASE_URL is not set. Run start.bat from the project root, or copy "
            "backend/.env.example to backend/.env and set DATABASE_URL."
        )
    secret_key: str = os.getenv("SECRET_KEY", "dev-only-insecure-secret-change-me")
    access_token_expire_minutes: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    cors_origins: list[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
        if origin.strip()
    ]
    seed_admin_password: str = os.getenv("SEED_ADMIN_PASSWORD", "")
    seed_demo_password: str = os.getenv("SEED_DEMO_PASSWORD", "")


settings = Settings()
