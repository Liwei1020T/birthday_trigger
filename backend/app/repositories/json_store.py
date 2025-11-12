import json
import threading
import uuid
from datetime import datetime
from pathlib import Path
from typing import Iterable, List, Optional

from ..core.config import settings
from ..models.domain import DataStore, DeliveryLog, Employee, EventDetail, Invitation, RSVP, RSVPStatus, Settings
from .base import Repository


class JsonDataRepository(Repository):
    """Simple JSON-backed repository for demo purposes."""

    def __init__(self, path: Optional[Path] = None) -> None:
        self.path = path or settings.data_store_path
        self._lock = threading.Lock()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if not self.path.exists():
            self._write(DataStore())

    def _read(self) -> DataStore:
        with self._lock:
            raw = json.loads(self.path.read_text())
        data = DataStore(**raw)
        return data

    def _write(self, data: DataStore) -> None:
        with self._lock:
            self.path.write_text(data.model_dump_json(indent=2))

    def list_employees(self) -> List[Employee]:
        return self._read().employees

    def get_employee(self, employee_id: str) -> Optional[Employee]:
        return next((emp for emp in self._read().employees if emp.id == employee_id), None)

    def get_employee_by_code(self, employee_code: str) -> Optional[Employee]:
        code = employee_code.strip().lower()
        return next(
            (emp for emp in self._read().employees if emp.employee_code.strip().lower() == code),
            None,
        )

    def upsert_invitation(self, invitation: Invitation) -> Invitation:
        data = self._read()
        updated = False
        for idx, existing in enumerate(data.invitations):
            if existing.id == invitation.id:
                data.invitations[idx] = invitation
                updated = True
                break
        if not updated:
            data.invitations.append(invitation)
        self._write(data)
        return invitation

    def list_invitations(self) -> List[Invitation]:
        return self._read().invitations

    def list_invitations_for_month(self, month_key: str) -> List[Invitation]:
        return [inv for inv in self._read().invitations if inv.month_key == month_key]

    def get_invitation(self, invitation_id: str) -> Optional[Invitation]:
        return next((inv for inv in self._read().invitations if inv.id == invitation_id), None)

    def log_delivery(self, log: DeliveryLog) -> None:
        data = self._read()
        data.delivery_logs.append(log)
        self._write(data)

    def list_delivery_logs(self, invitation_id: str) -> List[DeliveryLog]:
        return [log for log in self._read().delivery_logs if log.invitation_id == invitation_id]

    def list_delivery_logs_for_month(self, month_key: str) -> List[DeliveryLog]:
        data = self._read()
        invitation_month = {inv.id: inv.month_key for inv in data.invitations}
        return [log for log in data.delivery_logs if invitation_month.get(log.invitation_id) == month_key]

    def save_rsvp(self, rsvp: RSVP, invitation_status: RSVPStatus) -> None:
        data = self._read()
        data.rsvps = [existing for existing in data.rsvps if existing.invitation_id != rsvp.invitation_id]
        data.rsvps.append(rsvp)

        for idx, invitation in enumerate(data.invitations):
            if invitation.id == rsvp.invitation_id:
                invitation.last_sent_at = invitation.last_sent_at or datetime.utcnow()
                invitation.status = invitation_status
                data.invitations[idx] = invitation
                break

        self._write(data)

    def get_rsvp_by_invitation(self, invitation_id: str) -> Optional[RSVP]:
        return next((rsvp for rsvp in self._read().rsvps if rsvp.invitation_id == invitation_id), None)

    def list_rsvps(self) -> List[RSVP]:
        return self._read().rsvps

    def get_settings(self) -> Settings:
        return self._read().settings

    def _branch_key(self, branch: Optional[str]) -> str:
        return (branch or "__default__").strip().lower()

    def get_event_detail(self, month_key: str, branch: Optional[str] = None) -> Optional[EventDetail]:
        data = self._read()
        month_overrides = data.event_overrides.get(month_key)
        if not month_overrides:
            return None
        branch_key = self._branch_key(branch)
        if branch_key in month_overrides:
            return month_overrides[branch_key]
        return month_overrides.get(self._branch_key(None))

    def upsert_event_detail(self, detail: EventDetail) -> EventDetail:
        data = self._read()
        month_overrides = data.event_overrides.setdefault(detail.month_key, {})
        branch_key = self._branch_key(detail.branch)
        month_overrides[branch_key] = detail
        self._write(data)
        return detail

    def remove_event_detail(self, month_key: str, branch: Optional[str] = None) -> None:
        data = self._read()
        month_overrides = data.event_overrides.get(month_key)
        if not month_overrides:
            return
        branch_key = self._branch_key(branch)
        if branch_key in month_overrides:
            del month_overrides[branch_key]
        if not month_overrides:
            del data.event_overrides[month_key]
        self._write(data)

    def list_event_details(self) -> List[EventDetail]:
        data = self._read()
        details: List[EventDetail] = []
        for overrides in data.event_overrides.values():
            details.extend(overrides.values())
        return details

    def ensure_sample_data(self, employees: Iterable[Employee]) -> None:
        data = self._read()
        if data.employees:
            return
        data.employees = list(employees)
        self._write(data)

    def save_employees(self, employees: List[Employee]) -> None:
        data = self._read()
        data.employees = employees
        self._write(data)

    def generate_invitation_id(self) -> str:
        return str(uuid.uuid4())

    def generate_log_id(self) -> str:
        return str(uuid.uuid4())

    def generate_rsvp_id(self) -> str:
        return str(uuid.uuid4())


data_repository = JsonDataRepository()
