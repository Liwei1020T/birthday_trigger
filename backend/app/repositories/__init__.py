from __future__ import annotations

from .base import Repository
from .sql_store import SqlDataRepository

repository: Repository = SqlDataRepository()
