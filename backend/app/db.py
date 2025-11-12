from __future__ import annotations

from functools import lru_cache
from typing import Dict

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from .core.config import settings


def _build_connect_args() -> Dict[str, object]:
    if settings.database_url.startswith("sqlite"):
        return {"check_same_thread": False}
    return {}


engine = create_engine(
    settings.database_url,
    future=True,
    echo=False,
    connect_args=_build_connect_args(),
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, future=True)
Base = declarative_base()


@lru_cache(maxsize=1)
def init_db() -> None:
    from .repositories.sql_store import Base as repository_base  # Delay import

    repository_base.metadata.create_all(bind=engine)
