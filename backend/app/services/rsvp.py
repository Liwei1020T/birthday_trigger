from datetime import datetime
from typing import Optional

from fastapi import HTTPException, status

from ..core.security import decode_rsvp_token
from ..models.domain import Channel, Invitation, RSVP, RSVPStatus
from ..repositories import repository
from ..services.notifications import NotificationService
from ..utils.dates import celebration_datetime, next_month_key, resolve_celebration_context


class RSVPService:
    def __init__(self, notifier: Optional[NotificationService] = None) -> None:
        self.notifier = notifier or NotificationService()

    def validate_token(self, token: str) -> dict:
        payload = decode_rsvp_token(token)
        employee = repository.get_employee(payload["employee_id"])
        if not employee:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Employee not found")

        invitation = self._get_or_create_invitation(payload["employee_id"], payload["month"])
        if not invitation.token:
            invitation.token = token
            repository.upsert_invitation(invitation)
        event_context = self._event_context(invitation.month_key, employee.branch)
        existing_rsvp = repository.get_rsvp_by_invitation(invitation.id)
        return {
            "employee": employee,
            "invitation": invitation,
            "celebration_at": event_context["datetime"],
            "venue": event_context["venue"],
            "agenda": event_context["agenda"],
            "rsvp": existing_rsvp,
        }

    def get_event_info(self, month_key: Optional[str] = None, branch: Optional[str] = None) -> dict:
        return self._event_context(month_key, branch)

    async def submit(
        self,
        token: Optional[str],
        month_key: Optional[str],
        name: str,
        employee_code: str,
        attending: bool,
        meal_preference: Optional[str] = None,
    ) -> tuple[RSVP, str]:
        if token:
            payload = self.validate_token(token)
            employee = payload["employee"]
            invitation = payload["invitation"]
            event_context = {
                "month_key": invitation.month_key,
                "datetime": payload["celebration_at"],
                "venue": payload["venue"],
                "agenda": payload["agenda"],
            }
        else:
            if not employee_code:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Employee code is required")
            employee = repository.get_employee_by_code(employee_code)
            if not employee:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Employee not found")
            target_month = month_key or next_month_key()
            invitation = self._get_or_create_invitation(employee.id, target_month)
            event_context = self._event_context(target_month, employee.branch)

        rsvp = RSVP(
            id=repository.generate_rsvp_id(),
            invitation_id=invitation.id,
            employee_id=employee.id,
            name=name,
            employee_code_submitted=employee_code,
            attending=attending,
            meal_preference=meal_preference,
            submitted_at=datetime.utcnow(),
        )

        status_value = RSVPStatus.ATTENDING if attending else RSVPStatus.NOT_ATTENDING
        channel = await self.notifier.send_confirmation(
            employee=employee,
            invitation=invitation,
            attending=attending,
            meal_preference=meal_preference,
            celebration_at=event_context["datetime"],
            venue=event_context["venue"],
            agenda=event_context["agenda"],
        )
        if channel != Channel.NONE:
            rsvp.confirmation_channel = channel
            rsvp.confirmation_sent_at = datetime.utcnow()

        repository.save_rsvp(rsvp, status_value)
        return rsvp, event_context["month_key"]

    def _event_context(self, month_key: Optional[str], branch: Optional[str] = None) -> dict:
        month = month_key or next_month_key()
        settings_record = repository.get_settings()
        override = repository.get_event_detail(month, branch)
        context = resolve_celebration_context(month, settings_record, override)
        return {
            "month_key": month,
            "datetime": context["datetime"],
            "venue": context["venue"],
            "agenda": context["agenda"],
        }

    def _get_or_create_invitation(self, employee_id: str, month_key: str):
        existing = next(
            (inv for inv in repository.list_invitations_for_month(month_key) if inv.employee_id == employee_id),
            None,
        )
        if existing:
            return existing

        invitation = repository.upsert_invitation(
            Invitation(
                id=repository.generate_invitation_id(),
                employee_id=employee_id,
                month_key=month_key,
                created_at=datetime.utcnow(),
            )
        )
        return invitation
