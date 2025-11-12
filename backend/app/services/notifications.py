from __future__ import annotations

import asyncio
from datetime import datetime
import logging
from typing import Awaitable, Callable, Optional, Tuple

from jinja2 import Environment, FileSystemLoader, select_autoescape

from ..core.config import settings
from ..integrations.email import EmailProvider, get_email_provider
from ..integrations.sms import SMSProvider, get_sms_provider
from ..models.domain import Channel, DeliveryLog, DeliveryStatus, Employee, Invitation
from ..repositories import repository


logger = logging.getLogger(__name__)


env = Environment(
    loader=FileSystemLoader("backend/app/templates"),
    autoescape=select_autoescape(["html", "xml"]),
)


class NotificationService:
    def __init__(self, sms_provider: Optional[SMSProvider] = None, email_provider: Optional[EmailProvider] = None) -> None:
        self.sms_provider = sms_provider or get_sms_provider()
        self.email_provider = email_provider or get_email_provider()

    async def send_invitation(self, employee: Employee, invitation: Invitation, rsvp_url: str) -> Channel:
        channel = self._resolve_channel(employee)
        subject = "You're invited: Monthly celebration"
        context = {
            "employee": employee,
            "rsvp_url": rsvp_url,
            "month": invitation.month_key,
        }

        status = DeliveryStatus.SENT
        detail: Optional[str] = None

        if channel == Channel.SMS:
            status, detail = await self._send_with_retry(
                lambda: self.sms_provider.send_message(
                    employee.phone_number, self._render_text("sms_invitation.txt", context)
                ),
                channel,
                employee.id,
                "invitation",
            )
        elif channel == Channel.EMAIL:
            status, detail = await self._send_with_retry(
                lambda: self.email_provider.send_message(
                    employee.email,
                    subject,
                    body_html=self._render_html("email_invitation.html", context),
                    body_text=self._render_text("email_invitation.txt", context),
                ),
                channel,
                employee.id,
                "invitation",
            )
        else:
            channel = Channel.NONE
            status = DeliveryStatus.SKIPPED
            detail = "No delivery channel"

        self._log(invitation, channel, status, detail)
        return channel

    async def send_reminder(self, employee: Employee, invitation: Invitation, rsvp_url: str) -> Channel:
        channel = self._resolve_channel(employee)
        subject = "Reminder: Celebration RSVP"
        context = {
            "employee": employee,
            "rsvp_url": rsvp_url,
            "month": invitation.month_key,
        }

        status = DeliveryStatus.SENT
        detail: Optional[str] = None

        if channel == Channel.SMS:
            status, detail = await self._send_with_retry(
                lambda: self.sms_provider.send_message(
                    employee.phone_number, self._render_text("sms_reminder.txt", context)
                ),
                channel,
                employee.id,
                "reminder",
            )
        elif channel == Channel.EMAIL:
            status, detail = await self._send_with_retry(
                lambda: self.email_provider.send_message(
                    employee.email,
                    subject,
                    body_html=self._render_html("email_reminder.html", context),
                    body_text=self._render_text("email_reminder.txt", context),
                ),
                channel,
                employee.id,
                "reminder",
            )
        else:
            channel = Channel.NONE
            status = DeliveryStatus.SKIPPED
            detail = "No delivery channel"

        self._log(invitation, channel, status, detail)
        return channel

    async def send_confirmation(
        self,
        employee: Employee,
        invitation: Invitation,
        attending: bool,
        meal_preference: Optional[str],
        celebration_at: datetime,
        venue: Optional[str],
        agenda: Optional[str],
    ) -> Channel:
        channel = self._resolve_channel(employee)
        subject = "RSVP Confirmation"
        context = {
            "employee": employee,
            "invitation": invitation,
            "attending": attending,
            "meal_preference": meal_preference,
            "celebration_at": celebration_at,
            "venue": venue,
            "agenda": agenda,
            "rsvp_url": f"{settings.frontend_base_url}/rsvp?token={invitation.token}",
        }

        status = DeliveryStatus.SENT
        detail: Optional[str] = None

        if channel == Channel.SMS:
            status, detail = await self._send_with_retry(
                lambda: self.sms_provider.send_message(
                    employee.phone_number, self._render_text("sms_confirmation.txt", context)
                ),
                channel,
                employee.id,
                "confirmation",
            )
        elif channel == Channel.EMAIL:
            status, detail = await self._send_with_retry(
                lambda: self.email_provider.send_message(
                    employee.email,
                    subject,
                    body_html=self._render_html("email_confirmation.html", context),
                    body_text=self._render_text("email_confirmation.txt", context),
                ),
                channel,
                employee.id,
                "confirmation",
            )
        else:
            channel = Channel.NONE
            status = DeliveryStatus.SKIPPED
            detail = "No delivery channel"

        self._log(invitation, channel, status, detail)
        return channel

    def _resolve_channel(self, employee: Employee) -> Channel:
        if employee.phone_number:
            return Channel.SMS
        if employee.email:
            return Channel.EMAIL
        return Channel.NONE

    def _render_text(self, template_name: str, context: dict) -> str:
        template = env.get_template(template_name)
        return template.render(**context)

    def _render_html(self, template_name: str, context: dict) -> str:
        template = env.get_template(template_name)
        return template.render(**context)

    def _log(self, invitation: Invitation, channel: Channel, status: DeliveryStatus, detail: Optional[str] = None) -> None:
        log = DeliveryLog(
            id=repository.generate_log_id(),
            invitation_id=invitation.id,
            channel=channel,
            status=status,
            detail=detail,
            created_at=datetime.utcnow(),
        )
        repository.log_delivery(log)

    async def _send_with_retry(
        self,
        send_callable: Callable[[], Awaitable[None]],
        channel: Channel,
        employee_id: str,
        purpose: str,
        attempts: int = 3,
    ) -> Tuple[DeliveryStatus, Optional[str]]:
        for attempt in range(1, attempts + 1):
            try:
                await send_callable()
                return DeliveryStatus.SENT, None
            except Exception as exc:  # pragma: no cover - provider failures
                logger.warning(
                    "Channel %s attempt %s failed for %s (%s)", channel.value, attempt, purpose, employee_id, exc_info=exc
                )
                if attempt == attempts:
                    return DeliveryStatus.FAILED, str(exc)
                await asyncio.sleep(2 ** (attempt - 1))

        return DeliveryStatus.FAILED, "Unknown error"
