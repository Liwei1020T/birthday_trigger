from __future__ import annotations

from typing import Optional

from ..core.config import settings


class EmailProvider:
    async def send_message(self, to_email: str, subject: str, body_html: str, body_text: str) -> None:  # pragma: no cover
        raise NotImplementedError


class SMTPEmailProvider(EmailProvider):
    def __init__(self) -> None:
        try:
            import aiosmtplib
        except ImportError as exc:  # pragma: no cover - environment guard
            raise RuntimeError("aiosmtplib package not installed") from exc

        self.aiosmtplib = aiosmtplib

    async def send_message(self, to_email: str, subject: str, body_html: str, body_text: str) -> None:
        from email.message import EmailMessage

        message = EmailMessage()
        message["From"] = settings.smtp_username or "celebrations@example.com"
        message["To"] = to_email
        message["Subject"] = subject
        message.set_content(body_text)
        message.add_alternative(body_html, subtype="html")

        await self.aiosmtplib.send(
            message,
            hostname=settings.smtp_host,
            port=settings.smtp_port,
            username=settings.smtp_username,
            password=settings.smtp_password,
            start_tls=settings.smtp_use_tls,
        )


class ConsoleEmailProvider(EmailProvider):
    async def send_message(self, to_email: str, subject: str, body_html: str, body_text: str) -> None:  # pragma: no cover
        print(f"[EMAIL] → {to_email}: {subject}\n{body_text}")


def get_email_provider() -> EmailProvider:
    try:
        return SMTPEmailProvider()
    except Exception:
        return ConsoleEmailProvider()
