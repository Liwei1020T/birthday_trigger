from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import List, Optional

from ..models.domain import Employee
from ..repositories import repository

logger = logging.getLogger(__name__)


class HRDataSource:
    def __init__(self, path: Optional[Path] = None) -> None:
        self.path = path or Path("backend/data/hr_employees.json")

    def fetch_employees(self) -> List[Employee]:
        if not self.path.exists():
            logger.warning("HR employee snapshot not found at %s", self.path)
            return []

        raw = json.loads(self.path.read_text())
        return [Employee(**record) for record in raw]


class HRSyncService:
    def __init__(self, data_source: Optional[HRDataSource] = None) -> None:
        self.data_source = data_source or HRDataSource()

    async def sync(self) -> List[Employee]:
        employees = self.data_source.fetch_employees()
        if not employees:
            return []

        existing = {emp.id: emp for emp in repository.list_employees()}
        merged: List[Employee] = []
        for employee in employees:
            existing_emp = existing.get(employee.id)
            if existing_emp and existing_emp.do_not_contact:
                employee.do_not_contact = True
            merged.append(employee)

        repository.save_employees(merged)
        logger.info("HR sync completed for %s employees", len(merged))
        return merged


hr_sync_service = HRSyncService()
