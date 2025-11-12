import csv
import io
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response

from ..core.security import get_basic_auth
from ..models.api import (
    AdminSummary,
    CelebrationDetailResponse,
    CelebrationDetailUpdateRequest,
    InviteeDetail,
    ManualSendResponse,
    PaginatedInvitees,
    PlantListResponse,
    ResendResponse,
)
from ..models.domain import Channel
from ..services.admin import AdminService
from ..utils.dates import current_month_key


admin_router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(get_basic_auth)])


@admin_router.get("/invitees", response_model=PaginatedInvitees)
def list_invitees(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: Optional[str] = Query(None, description="Filter by RSVP status"),
    channel: Optional[str] = Query(None, description="Filter by channel"),
    branch: Optional[str] = Query(None, description="Filter by branch"),
    department: Optional[str] = Query(None, description="Filter by department"),
    search: Optional[str] = None,
    sort_by: str = Query("name", regex="^(name|rsvp_status|last_delivery_at)$"),
    sort_dir: str = Query("asc", regex="^(asc|desc)$"),
    month: Optional[str] = Query(None, description="Month in YYYY-MM"),
) -> PaginatedInvitees:
    service = AdminService()
    return service.list_invitees(
        page=page,
        page_size=page_size,
        status_filter=status,
        channel_filter=channel,
        branch_filter=branch,
        department_filter=department,
        search=search,
        sort_by=sort_by,
        sort_dir=sort_dir,
        month_key=month,
    )


@admin_router.get("/invitees/{invitation_id}", response_model=InviteeDetail)
def get_invitee(invitation_id: str) -> InviteeDetail:
    service = AdminService()
    return service.get_invitee_detail(invitation_id)


@admin_router.post("/invitees/{invitation_id}/resend", response_model=ResendResponse)
async def resend_invitation(invitation_id: str) -> ResendResponse:
    service = AdminService()
    channel = await service.resend_invitation(invitation_id)
    return ResendResponse(status="resent", channel=channel, invitation_id=invitation_id)


@admin_router.get("/summary", response_model=AdminSummary)
def get_admin_summary(
    month: Optional[str] = Query(None, description="Month in YYYY-MM"),
    branch: Optional[str] = Query(None, description="Filter summary by branch"),
) -> AdminSummary:
    service = AdminService()
    return service.get_summary(month_key=month, branch_filter=branch)


@admin_router.post("/notifications/monthly", response_model=ManualSendResponse)
async def trigger_monthly_notifications(
    month: Optional[str] = Query(None, description="Month in YYYY-MM"),
    branch: Optional[str] = Query(None, description="Branch/plant identifier"),
) -> ManualSendResponse:
    service = AdminService()
    target_month = month or current_month_key()
    invites = await service.trigger_monthly_invites(month_key=target_month, branch=branch)
    return ManualSendResponse(status="completed", sent_count=len(invites), month_key=target_month)


@admin_router.post("/notifications/reminders", response_model=ManualSendResponse)
async def trigger_weekly_notifications(
    month: Optional[str] = Query(None, description="Month in YYYY-MM"),
    branch: Optional[str] = Query(None, description="Branch/plant identifier"),
) -> ManualSendResponse:
    service = AdminService()
    target_month = month or current_month_key()
    reminders = await service.trigger_weekly_reminders(month_key=target_month, branch=branch)
    return ManualSendResponse(status="completed", sent_count=len(reminders), month_key=target_month)


@admin_router.get("/celebration", response_model=CelebrationDetailResponse)
def get_celebration_detail(
    month: Optional[str] = Query(None, description="Month in YYYY-MM"),
    branch: Optional[str] = Query(None, description="Branch/plant identifier"),
) -> CelebrationDetailResponse:
    service = AdminService()
    return service.get_celebration_detail(month_key=month, branch=branch)


@admin_router.put("/celebration", response_model=CelebrationDetailResponse)
def update_celebration_detail(payload: CelebrationDetailUpdateRequest) -> CelebrationDetailResponse:
    service = AdminService()
    return service.update_celebration_detail(payload)


@admin_router.get("/plants", response_model=PlantListResponse)
def list_plants() -> PlantListResponse:
    service = AdminService()
    return service.list_plants()


@admin_router.get("/export")
def export_invitees(
    status: Optional[str] = Query(None),
    channel: Optional[str] = Query(None),
    branch: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    search: Optional[str] = None,
    month: Optional[str] = Query(None),
) -> Response:
    service = AdminService()
    data = service.list_invitees(
        page=1,
        page_size=1000,
        status_filter=status,
        channel_filter=channel,
        branch_filter=branch,
        department_filter=department,
        search=search,
        month_key=month,
    )

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Invitation ID",
        "Employee Name",
        "Employee Code",
        "Branch",
        "Department",
        "Eligibility",
        "Channels",
        "Last Delivery",
        "RSVP Status",
        "Meal Preference",
    ])
    for item in data.items:
        detail = service.get_invitee_detail(item.invitation_id)
        writer.writerow(
            [
                item.invitation_id,
                item.name,
                item.employee_code,
                item.branch or "",
                item.department or "",
                item.eligibility_reason,
                ", ".join([channel.value for channel in item.channel_available]),
                item.last_delivery_at.isoformat() if item.last_delivery_at else "",
                item.rsvp_status.value,
                detail.meal_preference or "",
            ]
        )

    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=invitees.csv"},
    )
