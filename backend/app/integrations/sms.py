from __future__ import annotations

from typing import Optional

from ..core.config import settings


class SMSProvider:
    async def send_message(self, to: str, body: str) -> None:  # pragma: no cover - interface
        raise NotImplementedError


class TwilioSMSProvider(SMSProvider):
    def __init__(self) -> None:
        try:
            from twilio.rest import Client
        except ImportError as exc:  # pragma: no cover - environment guard
            raise RuntimeError("twilio package not installed") from exc

        if not all((settings.twilio_account_sid, settings.twilio_auth_token, settings.twilio_from_number)):
            raise RuntimeError("Twilio credentials not configured")

        self.client = Client(settings.twilio_account_sid, settings.twilio_auth_token)
        self.from_number = settings.twilio_from_number

    async def send_message(self, to: str, body: str) -> None:
        await run_blocking(self.client.messages.create, to=to, from_=self.from_number, body=body)


class ConsoleSMSProvider(SMSProvider):
    async def send_message(self, to: str, body: str) -> None:  # pragma: no cover - side effect
        print(f"[SMS] → {to}: {body}")


async def run_blocking(func, *args, **kwargs):
    import asyncio

    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, lambda: func(*args, **kwargs))


def get_sms_provider() -> SMSProvider:
    try:
        return TwilioSMSProvider()
    except Exception:
        return ConsoleSMSProvider()
