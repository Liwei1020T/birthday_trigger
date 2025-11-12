from __future__ import annotations

from collections import defaultdict
from datetime import datetime
from typing import Dict, List, Optional

from fastapi import HTTPException, status

from ..core.config import settings
from ..core.security import create_rsvp_token
from ..models.api import (
    AdminSummary,
    BranchStat,
    CelebrationDetailResponse,
    CelebrationDetailUpdateRequest,
    DepartmentStat,
    InviteeDetail,
    InviteeSummary,
    PaginatedInvitees,
    PlantListResponse,
)
from ..models.domain import Channel, DeliveryStatus, Employee, EventDetail, Invitation, RSVPStatus
from ..repositories import repository
from ..services.eligibility import milestone_year
from ..services.invitations import InvitationService
from ..services.notifications import NotificationService
from ..utils.dates import celebration_datetime, current_month_key, next_month_key, next_weekday_datetime, resolve_celebration_context


class AdminService:
    def __init__(self, notifier: Optional[NotificationService] = None) -> None:
        self.notifier = notifier or NotificationService()
        self.invitation_service = InvitationService(notifier=self.notifier)

    def list_invitees(
        self,
        page: int = 1,
        page_size: int = 20,
        status_filter: Optional[str] = None,
        channel_filter: Optional[str] = None,
        search: Optional[str] = None,
        branch_filter: Optional[str] = None,
        department_filter: Optional[str] = None,
        sort_by: str = "name",
        sort_dir: str = "asc",
        month_key: Optional[str] = None,
    ) -> PaginatedInvitees:
        month_key = month_key or next_month_key()
        employees = {emp.id: emp for emp in repository.list_employees()}
        invitations = [inv for inv in repository.list_invitations_for_month(month_key)]
        summaries: List[InviteeSummary] = []

        for invitation in invitations:
            employee = employees.get(invitation.employee_id)
            if not employee:
                continue

            rsvp_status = invitation.status or RSVPStatus.NO_RESPONSE
            if status_filter and rsvp_status.value != status_filter:
                continue

            channels = self._channel_list(employee)
            if channel_filter and channel_filter not in [ch.value for ch in channels]:
                continue

            employee_branch = (employee.branch or "").strip()
            employee_department = (employee.department or "").strip()

            if branch_filter and employee_branch.lower() != branch_filter.lower():
                continue

            if department_filter and employee_department.lower() != department_filter.lower():
                continue

            search_blob = " ".join(
                [
                    employee.name.lower(),
                    employee.employee_code.lower(),
                    employee_branch.lower(),
                    employee_department.lower(),
                ]
            )
            if search and search.lower() not in search_blob:
                continue

            summary = self._build_summary(employee, invitation, month_key)
            summaries.append(summary)

        reverse = sort_dir.lower() == "desc"

        def sort_key(item: InviteeSummary):
            if sort_by == "name":
                return item.name.lower()
            if sort_by == "rsvp_status":
                return item.rsvp_status.value
            if sort_by == "last_delivery_at":
                return item.last_delivery_at or datetime.min
            return item.name.lower()

        summaries.sort(key=sort_key, reverse=reverse)

        total = len(summaries)
        start = (page - 1) * page_size
        end = start + page_size
        items = summaries[start:end]

        return PaginatedInvitees(total=total, page=page, page_size=page_size, items=items)

    def get_invitee_detail(self, invitation_id: str) -> InviteeDetail:
        invitation = repository.get_invitation(invitation_id)
        if not invitation:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found")

        employee = repository.get_employee(invitation.employee_id)
        if not employee:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")

        invitee_summary = self._build_summary(employee, invitation, invitation.month_key)

        logs = [
            {
                "id": log.id,
                "channel": log.channel,
                "status": log.status,
                "detail": log.detail,
                "created_at": log.created_at,
            }
            for log in repository.list_delivery_logs(invitation.id)
        ]

        rsvp = repository.get_rsvp_by_invitation(invitation.id)

        return InviteeDetail(
            invitee=invitee_summary,
            email=employee.email,
            phone_number=employee.phone_number,
            meal_preference=rsvp.meal_preference if rsvp else None,
            delivery_logs=logs,
        )

    def get_summary(self, month_key: Optional[str] = None, branch_filter: Optional[str] = None) -> AdminSummary:
        month_key = month_key or next_month_key()
        branch_normalized = branch_filter.strip().lower() if branch_filter else None
        raw_employees = repository.list_employees()
        if branch_normalized:
            raw_employees = [
                emp for emp in raw_employees if (emp.branch or "").strip().lower() == branch_normalized
            ]
        employees = {emp.id: emp for emp in raw_employees}

        invitations = []
        for invitation in repository.list_invitations_for_month(month_key):
            employee = repository.get_employee(invitation.employee_id)
            if branch_normalized and (
                not employee or (employee.branch or "").strip().lower() != branch_normalized
            ):
                continue
            invitations.append(invitation)

        settings_record = repository.get_settings()
        override = repository.get_event_detail(month_key, branch_filter)

        month = month_key.split("-")[1]
        birthdays = sum(1 for emp in employees.values() if emp.birthday.strftime("%m") == month)
        awards = sum(1 for emp in employees.values() if milestone_year(emp, month_key))

        invitations_sent = sum(1 for invitation in invitations if invitation.last_sent_at)
        logs = repository.list_delivery_logs_for_month(month_key)
        total_logs = len(logs)
        successful_logs = sum(1 for log in logs if log.status == DeliveryStatus.SENT)
        delivery_success_rate = successful_logs / total_logs if total_logs else 0.0

        branch_rollup: Dict[str, Dict[RSVPStatus, int]] = defaultdict(
            lambda: {RSVPStatus.ATTENDING: 0, RSVPStatus.NOT_ATTENDING: 0, RSVPStatus.NO_RESPONSE: 0}
        )
        department_rollup: Dict[str, Dict[RSVPStatus, int]] = defaultdict(
            lambda: {RSVPStatus.ATTENDING: 0, RSVPStatus.NOT_ATTENDING: 0, RSVPStatus.NO_RESPONSE: 0}
        )

        for invitation in invitations:
            employee = employees.get(invitation.employee_id)
            if not employee:
                continue
            status = invitation.status or RSVPStatus.NO_RESPONSE
            branch_name = (employee.branch or "Unassigned").strip() or "Unassigned"
            department_name = (employee.department or "Unassigned").strip() or "Unassigned"
            branch_rollup[branch_name][status] += 1
            department_rollup[department_name][status] += 1

        branch_stats = [
            BranchStat(
                name=name,
                attending=counts[RSVPStatus.ATTENDING],
                not_attending=counts[RSVPStatus.NOT_ATTENDING],
                no_response=counts[RSVPStatus.NO_RESPONSE],
            )
            for name, counts in sorted(branch_rollup.items())
        ]

        department_stats = [
            DepartmentStat(
                name=name,
                attending=counts[RSVPStatus.ATTENDING],
                not_attending=counts[RSVPStatus.NOT_ATTENDING],
                no_response=counts[RSVPStatus.NO_RESPONSE],
            )
            for name, counts in sorted(department_rollup.items())
        ]

        reminder_at = next_weekday_datetime(settings_record.reminder_weekday, settings_record.reminder_hour)
        celebration_at = celebration_datetime(month_key, settings_record, override)

        return AdminSummary(
            birthdays_this_month=birthdays,
            awards_this_month=awards,
            invitations_sent=invitations_sent,
            delivery_success_rate=delivery_success_rate,
            next_celebration_at=celebration_at,
            next_reminder_at=reminder_at,
            branch_stats=branch_stats,
            department_stats=department_stats,
        )

    def _build_summary(self, employee: Employee, invitation: Invitation, month_key: str) -> InviteeSummary:
        logs = repository.list_delivery_logs(invitation.id)
        last_log = sorted(logs, key=lambda l: l.created_at)[-1] if logs else None
        return InviteeSummary(
            invitation_id=invitation.id,
            employee_id=employee.id,
            name=employee.name,
            employee_code=employee.employee_code,
            branch=employee.branch,
            department=employee.department,
            eligibility_reason=self._eligibility_reason(employee, month_key),
            channel_available=self._channel_list(employee),
            last_delivery_status=last_log.status if last_log else None,
            last_delivery_at=last_log.created_at if last_log else invitation.last_sent_at,
            rsvp_status=invitation.status or RSVPStatus.NO_RESPONSE,
        )

    async def resend_invitation(self, invitation_id: str) -> Channel:
        invitation = repository.get_invitation(invitation_id)
        if not invitation:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found")

        employee = repository.get_employee(invitation.employee_id)
        if not employee:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")

        token = invitation.token or create_rsvp_token(invitation.employee_id, invitation.month_key)
        rsvp_url = f"{settings.frontend_base_url}/rsvp?token={token}"
        channel = await self.notifier.send_invitation(employee, invitation, rsvp_url)
        invitation.channel_used = channel
        invitation.last_sent_at = datetime.utcnow()
        repository.upsert_invitation(invitation)
        return channel

    async def trigger_monthly_invites(self, month_key: Optional[str] = None, branch: Optional[str] = None) -> List[Invitation]:
        month_key = month_key or next_month_key()
        return await self.invitation_service.send_monthly_invites(month_key=month_key, branch=branch)

    async def trigger_weekly_reminders(self, month_key: Optional[str] = None, branch: Optional[str] = None) -> List[Invitation]:
        month_key = month_key or current_month_key()
        return await self.invitation_service.send_weekly_reminders(month_key=month_key, branch=branch)

    def list_plants(self) -> PlantListResponse:
        seen: Dict[str, str] = {}

        def remember(value: Optional[str]) -> None:
            if not value:
                return
            normalized = value.strip()
            if not normalized:
                return
            key = normalized.lower()
            seen.setdefault(key, normalized)

        for employee in repository.list_employees():
            remember(employee.branch)

        for detail in repository.list_event_details():
            remember(detail.branch)

        plants = sorted(seen.values(), key=lambda name: name.lower())
        return PlantListResponse(plants=plants)

    def _eligibility_reason(self, employee: Employee, month_key: str) -> str:
        reasons = []
        if employee.birthday.strftime("%m") == month_key.split("-")[1]:
            reasons.append("Birthday")
        years = int(month_key.split("-")[0]) - employee.hire_date.year
        if employee.hire_date.strftime("%m") == month_key.split("-")[1] and years in {3, 5, 10, 15, 20}:
            reasons.append(f"{years}-year Anniversary")
        return "/".join(reasons) or "Birthday"

    def _channel_list(self, employee: Employee) -> List[Channel]:
        channels: List[Channel] = []
        if employee.phone_number:
            channels.append(Channel.SMS)
        if employee.email:
            channels.append(Channel.EMAIL)
        if not channels:
            channels.append(Channel.NONE)
        return channels

    def get_celebration_detail(self, month_key: Optional[str] = None, branch: Optional[str] = None) -> CelebrationDetailResponse:
        month_key = month_key or next_month_key()
        settings_record = repository.get_settings()
        override = repository.get_event_detail(month_key, branch)
        context = resolve_celebration_context(month_key, settings_record, override)
        return CelebrationDetailResponse(
            month_key=month_key,
            branch=branch,
            day=context["day"],
            hour=context["hour"],
            minute=context["minute"],
            venue=context["venue"],
            agenda=context["agenda"],
            effective_datetime=context["datetime"],
            is_override=override is not None,
        )

    def update_celebration_detail(self, payload: CelebrationDetailUpdateRequest) -> CelebrationDetailResponse:
        month_key = payload.month_key or next_month_key()
        branch = payload.branch
        if payload.reset_to_default:
            repository.remove_event_detail(month_key, branch)
        else:
            if payload.day is None or payload.hour is None or payload.minute is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST, detail="Day, hour, and minute are required unless resetting"
                )
            detail = EventDetail(
                month_key=month_key,
                branch=branch,
                celebration_day=payload.day,
                celebration_hour=payload.hour,
                celebration_minute=payload.minute,
                celebration_venue=payload.venue,
                celebration_agenda=payload.agenda,
            )
            repository.upsert_event_detail(detail)

        return self.get_celebration_detail(month_key, branch)
