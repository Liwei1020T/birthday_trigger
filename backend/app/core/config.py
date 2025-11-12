from pathlib import Path
from typing import List, Optional

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    project_name: str = "Celebration Notifier"
    api_prefix: str = "/api/v1"
    allowed_origins: List[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    frontend_base_url: str = "http://localhost:5173"

    admin_username: str = "admin"
    admin_password: str = "admin123"

    rsvp_secret_key: str = "change-me"
    rsvp_token_expiry_hours: int = 720

    twilio_account_sid: Optional[str] = None
    twilio_auth_token: Optional[str] = None
    twilio_from_number: Optional[str] = None

    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_username: Optional[str] = None
    smtp_password: Optional[str] = None
    smtp_use_tls: bool = False

    data_store_path: Path = Path("backend/data/store.json")
    database_url: str = "postgresql+psycopg://postgres:system@localhost:5432/celebration"

    celebration_cutoff_weekday: int = 4  # Friday
    celebration_cutoff_hour: int = 17

    class Config:
        env_prefix = "CELEBRATION_"
        env_file = ".env"
        case_sensitive = False


settings = Settings()
