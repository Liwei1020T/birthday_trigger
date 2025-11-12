from __future__ import annotations

import calendar
from datetime import date, datetime, time, timedelta
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from ..models.domain import EventDetail, Settings


def current_month_key(today: date | None = None) -> str:
    today = today or date.today()
    return today.strftime("%Y-%m")


def month_key_for_date(value: date) -> str:
    return value.strftime("%Y-%m")


def parse_iso(dt_str: str) -> datetime:
    return datetime.fromisoformat(dt_str)


def celebration_datetime(
    month_key: str, settings: "Settings", override: "EventDetail" | None = None
) -> datetime:
    year, month = (int(part) for part in month_key.split("-"))
    _, days_in_month = calendar.monthrange(year, month)
    day = override.celebration_day if override else settings.celebration_day
    day = min(day, days_in_month)
    hour = override.celebration_hour if override else settings.celebration_hour
    minute = override.celebration_minute if override else settings.celebration_minute
    return datetime(year, month, day, hour, minute)


def next_month_key(today: date | None = None) -> str:
    today = today or date.today()
    year = today.year + (1 if today.month == 12 else 0)
    month = 1 if today.month == 12 else today.month + 1
    return f"{year:04d}-{month:02d}"


def next_weekday_datetime(weekday: int, hour: int, minute: int = 0, now: datetime | None = None) -> datetime:
    now = now or datetime.utcnow()
    days_ahead = (weekday - now.weekday()) % 7
    candidate_date = now.date() + timedelta(days=days_ahead)
    candidate = datetime.combine(candidate_date, time(hour=hour, minute=minute))
    if candidate <= now:
        candidate += timedelta(days=7)
    return candidate


def resolve_celebration_context(
    month_key: str, settings: "Settings", override: "EventDetail" | None = None
) -> dict:
    event_at = celebration_datetime(month_key, settings, override)
    venue = override.celebration_venue if override and override.celebration_venue is not None else settings.celebration_venue
    agenda = override.celebration_agenda if override and override.celebration_agenda is not None else settings.celebration_agenda
    day = override.celebration_day if override else settings.celebration_day
    hour = override.celebration_hour if override else settings.celebration_hour
    minute = override.celebration_minute if override else settings.celebration_minute
    return {
        "datetime": event_at,
        "venue": venue,
        "agenda": agenda,
        "day": day,
        "hour": hour,
        "minute": minute,
    }
