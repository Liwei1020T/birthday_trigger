from datetime import date, datetime
from enum import Enum
from typing import Dict, List, Optional

from pydantic import BaseModel, Field


class Channel(str, Enum):
    SMS = "sms"
    EMAIL = "email"
    WHATSAPP = "whatsapp"
    NONE = "none"


class DeliveryStatus(str, Enum):
    SENT = "sent"
    FAILED = "failed"
    SKIPPED = "skipped"


class RSVPStatus(str, Enum):
    ATTENDING = "attending"
    NOT_ATTENDING = "not_attending"
    NO_RESPONSE = "no_response"


class Employee(BaseModel):
    id: str
    employee_code: str
    name: str
    phone_number: Optional[str] = None
    email: Optional[str] = None
    branch: Optional[str] = None
    department: Optional[str] = None
    birthday: date
    hire_date: date
    do_not_contact: bool = False


class Invitation(BaseModel):
    id: str
    employee_id: str
    month_key: str  # YYYY-MM
    created_at: datetime
    last_sent_at: Optional[datetime] = None
    channel_used: Optional[Channel] = None
    status: RSVPStatus = RSVPStatus.NO_RESPONSE
    token: Optional[str] = None


class RSVP(BaseModel):
    id: str
    invitation_id: str
    employee_id: str
    name: str
    employee_code_submitted: str
    attending: bool
    meal_preference: Optional[str] = None
    confirmation_channel: Optional[Channel] = None
    confirmation_sent_at: Optional[datetime] = None
    submitted_at: datetime


class DeliveryLog(BaseModel):
    id: str
    invitation_id: str
    channel: Channel
    status: DeliveryStatus
    detail: Optional[str] = None
    created_at: datetime


class Settings(BaseModel):
    celebration_day: int = 25
    celebration_hour: int = 15
    celebration_minute: int = 0
    celebration_venue: Optional[str] = None
    celebration_agenda: Optional[str] = None
    reminder_weekday: int = 0  # Monday
    reminder_hour: int = 9


class EventDetail(BaseModel):
    month_key: str  # YYYY-MM
    branch: Optional[str] = None
    celebration_day: int
    celebration_hour: int
    celebration_minute: int
    celebration_venue: Optional[str] = None
    celebration_agenda: Optional[str] = None


class DataStore(BaseModel):
    employees: List[Employee] = Field(default_factory=list)
    invitations: List[Invitation] = Field(default_factory=list)
    rsvps: List[RSVP] = Field(default_factory=list)
    delivery_logs: List[DeliveryLog] = Field(default_factory=list)
    settings: Settings = Settings()
    event_overrides: Dict[str, Dict[str, EventDetail]] = Field(default_factory=dict)
