from __future__ import annotations

from typing import List, Protocol

from ..models.domain import DeliveryLog, Employee, EventDetail, Invitation, RSVP, RSVPStatus, Settings
from ..models.api import CelebrationDetailUpdateRequest


class Repository(Protocol):
    def list_employees(self) -> List[Employee]:
        ...

    def list_invitations(self) -> List[Invitation]:
        ...

    def list_invitations_for_month(self, month_key: str) -> List[Invitation]:
        ...

    def get_invitation(self, invitation_id: str) -> Invitation | None:
        ...

    def get_employee(self, employee_id: str) -> Employee | None:
        ...

    def get_employee_by_code(self, employee_code: str) -> Employee | None:
        ...

    def upsert_invitation(self, invitation: Invitation) -> Invitation:
        ...

    def log_delivery(self, log: DeliveryLog) -> None:
        ...

    def list_delivery_logs(self, invitation_id: str) -> List[DeliveryLog]:
        ...

    def list_delivery_logs_for_month(self, month_key: str) -> List[DeliveryLog]:
        ...

    def save_rsvp(self, rsvp: RSVP, invitation_status: RSVPStatus) -> None:
        ...

    def get_rsvp_by_invitation(self, invitation_id: str) -> RSVP | None:
        ...

    def list_rsvps(self) -> List[RSVP]:
        ...

    def get_settings(self) -> Settings:
        ...

    def get_event_detail(self, month_key: str, branch: str | None = None) -> EventDetail | None:
        ...

    def upsert_event_detail(self, detail: EventDetail) -> EventDetail:
        ...

    def remove_event_detail(self, month_key: str, branch: str | None = None) -> None:
        ...

    def ensure_sample_data(self, employees: List[Employee]) -> None:
        ...

    def save_employees(self, employees: List[Employee]) -> None:
        ...

    def generate_invitation_id(self) -> str:
        ...

    def generate_log_id(self) -> str:
        ...

    def generate_rsvp_id(self) -> str:
        ...

    def list_event_details(self) -> List[EventDetail]:
        ...
