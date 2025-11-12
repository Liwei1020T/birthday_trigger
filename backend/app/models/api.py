from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel

from .domain import Channel, DeliveryStatus, RSVPStatus


class RSVPSubmitRequest(BaseModel):
    token: Optional[str] = None
    month_key: Optional[str] = None
    name: str
    employee_code: str
    attending: bool
    meal_preference: Optional[str] = None


class RSVPPreview(BaseModel):
    name: str
    employee_code: str
    attending: Optional[bool] = None


class CelebrationInfo(BaseModel):
    month: str
    celebration_at: datetime
    venue: Optional[str] = None
    agenda: Optional[str] = None


class RSVPValidationResponse(BaseModel):
    employee_name: str
    employee_code: str
    branch: Optional[str]
    department: Optional[str]
    celebration: CelebrationInfo
    existing_status: Optional[RSVPStatus] = None
    meal_preference: Optional[str] = None


class RSVPSubmitResponse(BaseModel):
    status: RSVPStatus
    submitted_at: datetime
    meal_preference: Optional[str] = None
    celebration_month: Optional[str] = None


class InviteeSummary(BaseModel):
    invitation_id: str
    employee_id: str
    name: str
    employee_code: str
    branch: Optional[str]
    department: Optional[str]
    eligibility_reason: str
    channel_available: List[Channel]
    last_delivery_status: Optional[DeliveryStatus]
    last_delivery_at: Optional[datetime]
    rsvp_status: RSVPStatus


class PaginatedInvitees(BaseModel):
    total: int
    page: int
    page_size: int
    items: List[InviteeSummary]


class InviteeDetail(BaseModel):
    invitee: InviteeSummary
    email: Optional[str]
    phone_number: Optional[str]
    meal_preference: Optional[str]
    delivery_logs: List[dict]


class ResendResponse(BaseModel):
    status: str
    channel: Channel
    invitation_id: str


class BranchStat(BaseModel):
    name: str
    attending: int
    not_attending: int
    no_response: int


class DepartmentStat(BaseModel):
    name: str
    attending: int
    not_attending: int
    no_response: int


class AdminSummary(BaseModel):
    birthdays_this_month: int
    awards_this_month: int
    invitations_sent: int
    delivery_success_rate: float
    next_celebration_at: datetime
    next_reminder_at: Optional[datetime]
    branch_stats: List[BranchStat]
    department_stats: List[DepartmentStat]


class ManualSendResponse(BaseModel):
    status: str
    sent_count: int
    month_key: str


class CelebrationDetailResponse(BaseModel):
    month_key: str
    branch: Optional[str]
    day: int
    hour: int
    minute: int
    venue: Optional[str]
    agenda: Optional[str]
    effective_datetime: datetime
    is_override: bool


class CelebrationDetailUpdateRequest(BaseModel):
    month_key: Optional[str] = None
    branch: Optional[str] = None
    day: Optional[int] = None
    hour: Optional[int] = None
    minute: Optional[int] = None
    venue: Optional[str] = None
    agenda: Optional[str] = None
    reset_to_default: bool = False


class PlantListResponse(BaseModel):
    plants: List[str]
