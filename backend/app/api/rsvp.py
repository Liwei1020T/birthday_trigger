from fastapi import APIRouter, Query

from typing import Optional

from ..models.api import CelebrationInfo, RSVPSubmitRequest, RSVPSubmitResponse, RSVPValidationResponse
from ..models.domain import RSVPStatus
from ..services.rsvp import RSVPService


rsvp_router = APIRouter(prefix="/rsvp", tags=["rsvp"])


@rsvp_router.get("/validate", response_model=RSVPValidationResponse)
def validate_rsvp(token: str = Query(...)) -> RSVPValidationResponse:
    service = RSVPService()
    payload = service.validate_token(token)
    employee = payload["employee"]
    invitation = payload["invitation"]
    rsvp = payload["rsvp"]
    venue = payload["venue"]
    agenda = payload["agenda"]
    celebration = CelebrationInfo(
        month=invitation.month_key,
        celebration_at=payload["celebration_at"],
        venue=venue,
        agenda=agenda,
    )
    return RSVPValidationResponse(
        employee_name=employee.name,
        employee_code=employee.employee_code,
        branch=employee.branch,
        department=employee.department,
        celebration=celebration,
        existing_status=rsvp.status if rsvp else None,
        meal_preference=rsvp.meal_preference if rsvp else None,
    )


@rsvp_router.post("", response_model=RSVPSubmitResponse)
async def submit_rsvp(request: RSVPSubmitRequest) -> RSVPSubmitResponse:
    service = RSVPService()
    rsvp, celebration_month = await service.submit(
        request.token,
        request.month_key,
        request.name,
        request.employee_code,
        request.attending,
        meal_preference=request.meal_preference,
    )
    status_value = RSVPStatus.ATTENDING if rsvp.attending else RSVPStatus.NOT_ATTENDING
    return RSVPSubmitResponse(
        status=status_value,
        submitted_at=rsvp.submitted_at,
        meal_preference=rsvp.meal_preference,
        celebration_month=celebration_month,
    )


@rsvp_router.get("/event", response_model=CelebrationInfo)
def get_event_detail(month: Optional[str] = Query(None), branch: Optional[str] = Query(None)) -> CelebrationInfo:
    service = RSVPService()
    context = service.get_event_info(month, branch)
    return CelebrationInfo(
        month=context["month_key"],
        celebration_at=context["datetime"],
        venue=context["venue"],
        agenda=context["agenda"],
    )
