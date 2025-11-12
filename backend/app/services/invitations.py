from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from ..core.config import settings
from ..core.security import create_rsvp_token
from ..models.domain import Channel, Invitation, RSVPStatus
from ..repositories import repository
from ..services.eligibility import employees_for_month
from ..utils.dates import current_month_key, next_month_key
from .notifications import NotificationService


class InvitationService:
    def __init__(self, notifier: Optional[NotificationService] = None) -> None:
        self.notifier = notifier or NotificationService()

    async def send_monthly_invites(self, month_key: Optional[str] = None, branch: Optional[str] = None) -> List[Invitation]:
        month_key = month_key or next_month_key()
        employees = employees_for_month(repository.list_employees(), month_key)
        if branch:
            normalized = branch.strip().lower()
            employees = [emp for emp in employees if (emp.branch or "").strip().lower() == normalized]

        sent: List[Invitation] = []
        for employee in employees:
            invitation = self._get_or_create_invitation(employee.id, month_key)

            if invitation.last_sent_at:
                # Already invited; skip to respect idempotence
                continue

            token = create_rsvp_token(employee.id, month_key)
            invitation.token = token
            invitation.last_sent_at = datetime.utcnow()

            rsvp_url = self._build_rsvp_url(token)
            channel = await self.notifier.send_invitation(employee, invitation, rsvp_url)
            invitation.channel_used = channel
            repository.upsert_invitation(invitation)
            sent.append(invitation)

        return sent

    async def send_weekly_reminders(self, month_key: Optional[str] = None, branch: Optional[str] = None) -> List[Invitation]:
        month_key = month_key or current_month_key()
        invitations = repository.list_invitations_for_month(month_key)
        reminders: List[Invitation] = []
        for invitation in invitations:
            if invitation.status != RSVPStatus.NO_RESPONSE:
                continue

            employee = repository.get_employee(invitation.employee_id)
            if not employee:
                continue
            if branch:
                normalized = branch.strip().lower()
                if (employee.branch or "").strip().lower() != normalized:
                    continue

            if invitation.last_sent_at and (datetime.utcnow() - invitation.last_sent_at).days < 6:
                # Avoid duplicate reminders within the same week
                continue

            token = invitation.token or create_rsvp_token(employee.id, month_key)
            invitation.token = token

            rsvp_url = self._build_rsvp_url(token)
            channel = await self.notifier.send_reminder(employee, invitation, rsvp_url)
            invitation.channel_used = channel
            invitation.last_sent_at = datetime.utcnow()
            repository.upsert_invitation(invitation)
            reminders.append(invitation)

        return reminders

    def _get_or_create_invitation(self, employee_id: str, month_key: str) -> Invitation:
        existing = next(
            (inv for inv in repository.list_invitations_for_month(month_key) if inv.employee_id == employee_id),
            None,
        )
        if existing:
            return existing

        invitation = Invitation(
            id=repository.generate_invitation_id(),
            employee_id=employee_id,
            month_key=month_key,
            created_at=datetime.utcnow(),
            status=RSVPStatus.NO_RESPONSE,
        )
        return repository.upsert_invitation(invitation)

    def _build_rsvp_url(self, token: str) -> str:
        return f"{settings.frontend_base_url}/rsvp?token={token}"
