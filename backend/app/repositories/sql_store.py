from __future__ import annotations

import uuid
from datetime import datetime
from typing import Iterable, List, Optional

from sqlalchemy import Column, Date, DateTime, ForeignKey, Integer, String, Table, Text, select, literal, Boolean, text
from sqlalchemy.orm import Mapped, mapped_column, relationship, Session

from ..db import Base, SessionLocal, init_db
from ..models.domain import Channel, DeliveryLog, Employee, EventDetail, Invitation, RSVP, RSVPStatus, Settings
from ..repositories.base import Repository


class EmployeeModel(Base):
    __tablename__ = "employees"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    employee_code: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    phone_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    branch: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    department: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    birthday: Mapped[datetime] = mapped_column(Date, nullable=False)
    hire_date: Mapped[datetime] = mapped_column(Date, nullable=False)
    do_not_contact: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)


class InvitationModel(Base):
    __tablename__ = "invitations"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    employee_id: Mapped[str] = mapped_column(String, ForeignKey("employees.id"), nullable=False)
    month_key: Mapped[str] = mapped_column(String, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    last_sent_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    channel_used: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    token: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, default=RSVPStatus.NO_RESPONSE.value)


class RSVPModel(Base):
    __tablename__ = "rsvps"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    invitation_id: Mapped[str] = mapped_column(String, ForeignKey("invitations.id"), nullable=False, unique=True)
    employee_id: Mapped[str] = mapped_column(String, ForeignKey("employees.id"), nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    employee_code_submitted: Mapped[str] = mapped_column(String, nullable=False)
    attending: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    meal_preference: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    confirmation_channel: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    confirmation_sent_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    submitted_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)


class DeliveryLogModel(Base):
    __tablename__ = "delivery_logs"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    invitation_id: Mapped[str] = mapped_column(String, ForeignKey("invitations.id"), nullable=False)
    channel: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False)
    detail: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)


class SettingsModel(Base):
    __tablename__ = "settings"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    celebration_day: Mapped[int] = mapped_column(Integer, nullable=False, default=25)
    celebration_hour: Mapped[int] = mapped_column(Integer, nullable=False, default=16)
    celebration_minute: Mapped[int] = mapped_column(Integer, nullable=False, default=30)
    celebration_venue: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    celebration_agenda: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reminder_weekday: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    reminder_hour: Mapped[int] = mapped_column(Integer, nullable=False, default=9)


class EventOverrideModel(Base):
    __tablename__ = "event_overrides"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    month_key: Mapped[str] = mapped_column(String, nullable=False, index=True)
    branch: Mapped[Optional[str]] = mapped_column(String, nullable=True, index=True)
    celebration_day: Mapped[int] = mapped_column(Integer, nullable=False)
    celebration_hour: Mapped[int] = mapped_column(Integer, nullable=False)
    celebration_minute: Mapped[int] = mapped_column(Integer, nullable=False)
    celebration_venue: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    celebration_agenda: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


def _to_employee(employee: EmployeeModel) -> Employee:
    return Employee(
        id=employee.id,
        employee_code=employee.employee_code,
        name=employee.name,
        phone_number=employee.phone_number,
        email=employee.email,
        branch=employee.branch,
        department=employee.department,
        birthday=employee.birthday,
        hire_date=employee.hire_date,
        do_not_contact=bool(employee.do_not_contact),
    )


def _to_invitation(invitation: InvitationModel) -> Invitation:
    return Invitation(
        id=invitation.id,
        employee_id=invitation.employee_id,
        month_key=invitation.month_key,
        created_at=invitation.created_at,
        last_sent_at=invitation.last_sent_at,
        channel_used=Channel(invitation.channel_used) if invitation.channel_used else None,
        token=invitation.token,
        status=RSVPStatus(invitation.status),
    )


def _to_rsvp(rsvp: RSVPModel) -> RSVP:
    return RSVP(
        id=rsvp.id,
        invitation_id=rsvp.invitation_id,
        employee_id=rsvp.employee_id,
        name=rsvp.name,
        employee_code_submitted=rsvp.employee_code_submitted,
        attending=bool(rsvp.attending),
        meal_preference=rsvp.meal_preference,
        confirmation_channel=Channel(rsvp.confirmation_channel) if rsvp.confirmation_channel else None,
        confirmation_sent_at=rsvp.confirmation_sent_at,
        submitted_at=rsvp.submitted_at,
    )


def _to_log(log: DeliveryLogModel) -> DeliveryLog:
    return DeliveryLog(
        id=log.id,
        invitation_id=log.invitation_id,
        channel=Channel(log.channel),
        status=log.status,
        detail=log.detail,
        created_at=log.created_at,
    )


def _to_event(detail: EventOverrideModel) -> EventDetail:
    return EventDetail(
        month_key=detail.month_key,
        branch=detail.branch,
        celebration_day=detail.celebration_day,
        celebration_hour=detail.celebration_hour,
        celebration_minute=detail.celebration_minute,
        celebration_venue=detail.celebration_venue,
        celebration_agenda=detail.celebration_agenda,
    )


def _ensure_settings(session: Session) -> SettingsModel:
    settings_row = session.query(SettingsModel).order_by(SettingsModel.id).first()
    if settings_row:
        return settings_row
    default = SettingsModel()
    session.add(default)
    session.flush()
    return default


class SqlDataRepository(Repository):
    def __init__(self) -> None:
        init_db()
        self.session_factory = SessionLocal

    def _session(self) -> Session:
        return self.session_factory()

    def list_employees(self) -> List[Employee]:
        with self._session() as session:
            rows = session.scalars(select(EmployeeModel)).all()
        return [_to_employee(row) for row in rows]

    def list_invitations(self) -> List[Invitation]:
        with self._session() as session:
            rows = session.scalars(select(InvitationModel)).all()
        return [_to_invitation(row) for row in rows]

    def list_invitations_for_month(self, month_key: str) -> List[Invitation]:
        with self._session() as session:
            rows = session.scalars(select(InvitationModel).where(InvitationModel.month_key == month_key)).all()
        return [_to_invitation(row) for row in rows]

    def get_invitation(self, invitation_id: str) -> Invitation | None:
        with self._session() as session:
            row = session.get(InvitationModel, invitation_id)
            return _to_invitation(row) if row else None

    def get_employee(self, employee_id: str) -> Employee | None:
        with self._session() as session:
            row = session.get(EmployeeModel, employee_id)
            return _to_employee(row) if row else None

    def get_employee_by_code(self, employee_code: str) -> Employee | None:
        with self._session() as session:
            row = session.scalar(select(EmployeeModel).where(EmployeeModel.employee_code == employee_code))
            return _to_employee(row) if row else None

    def upsert_invitation(self, invitation: Invitation) -> Invitation:
        with self._session() as session:
            instance = session.get(InvitationModel, invitation.id)
            if not instance:
                instance = InvitationModel(id=invitation.id)
                session.add(instance)
            instance.employee_id = invitation.employee_id
            instance.month_key = invitation.month_key
            instance.created_at = invitation.created_at
            instance.last_sent_at = invitation.last_sent_at
            instance.channel_used = invitation.channel_used.value if invitation.channel_used else None
            instance.token = invitation.token
            instance.status = invitation.status.value
            session.commit()
        return invitation

    def log_delivery(self, log: DeliveryLog) -> None:
        with self._session() as session:
            session.add(
                DeliveryLogModel(
                    id=log.id,
                    invitation_id=log.invitation_id,
                    channel=log.channel.value,
                    status=log.status,
                    detail=log.detail,
                    created_at=log.created_at,
                )
            )
            session.commit()

    def list_delivery_logs(self, invitation_id: str) -> List[DeliveryLog]:
        with self._session() as session:
            rows = session.scalars(select(DeliveryLogModel).where(DeliveryLogModel.invitation_id == invitation_id)).all()
        return [_to_log(row) for row in rows]

    def list_delivery_logs_for_month(self, month_key: str) -> List[DeliveryLog]:
        with self._session() as session:
            rows = session.execute(
                select(DeliveryLogModel).join(InvitationModel).where(InvitationModel.month_key == month_key)
            ).scalars().all()
        return [_to_log(row) for row in rows]

    def save_rsvp(self, rsvp: RSVP, invitation_status: RSVPStatus) -> None:
        with self._session() as session:
            existing = session.get(RSVPModel, rsvp.id)
            if not existing:
                existing = RSVPModel(
                    id=rsvp.id,
                    invitation_id=rsvp.invitation_id,
                    employee_id=rsvp.employee_id,
                    name=rsvp.name,
                    employee_code_submitted=rsvp.employee_code_submitted,
                    attending=int(rsvp.attending),
                    meal_preference=rsvp.meal_preference,
                    confirmation_channel=rsvp.confirmation_channel.value if rsvp.confirmation_channel else None,
                    confirmation_sent_at=rsvp.confirmation_sent_at,
                    submitted_at=rsvp.submitted_at,
                )
                session.add(existing)
            else:
                existing.name = rsvp.name
                existing.employee_code_submitted = rsvp.employee_code_submitted
                existing.attending = int(rsvp.attending)
                existing.meal_preference = rsvp.meal_preference
                existing.confirmation_channel = (
                    rsvp.confirmation_channel.value if rsvp.confirmation_channel else None
                )
                existing.confirmation_sent_at = rsvp.confirmation_sent_at
                existing.submitted_at = rsvp.submitted_at

            invitation = session.get(InvitationModel, rsvp.invitation_id)
            if invitation:
                invitation.status = invitation_status.value
            session.commit()

    def get_rsvp_by_invitation(self, invitation_id: str) -> RSVP | None:
        with self._session() as session:
            row = session.scalar(select(RSVPModel).where(RSVPModel.invitation_id == invitation_id))
            return _to_rsvp(row) if row else None

    def list_rsvps(self) -> List[RSVP]:
        with self._session() as session:
            rows = session.scalars(select(RSVPModel)).all()
        return [_to_rsvp(row) for row in rows]

    def get_settings(self) -> Settings:
        with self._session() as session:
            row = _ensure_settings(session)
            session.refresh(row)
            return Settings(
                celebration_day=row.celebration_day,
                celebration_hour=row.celebration_hour,
                celebration_minute=row.celebration_minute,
                celebration_venue=row.celebration_venue,
                celebration_agenda=row.celebration_agenda,
                reminder_weekday=row.reminder_weekday,
                reminder_hour=row.reminder_hour,
            )

    def get_event_detail(self, month_key: str, branch: Optional[str] = None) -> Optional[EventDetail]:
        with self._session() as session:
            query = select(EventOverrideModel).where(EventOverrideModel.month_key == month_key)
            if branch:
                query = query.where(EventOverrideModel.branch == branch)
            row = session.scalar(query.order_by(EventOverrideModel.branch.desc()))
            return _to_event(row) if row else None

    def upsert_event_detail(self, detail: EventDetail) -> EventDetail:
        with self._session() as session:
            query = select(EventOverrideModel).where(EventOverrideModel.month_key == detail.month_key)
            if detail.branch:
                query = query.where(EventOverrideModel.branch == detail.branch)
            else:
                query = query.where(EventOverrideModel.branch.is_(None))
            existing = session.scalar(query)
            if not existing:
                existing = EventOverrideModel(
                    month_key=detail.month_key,
                    branch=detail.branch,
                )
                session.add(existing)
            existing.celebration_day = detail.celebration_day
            existing.celebration_hour = detail.celebration_hour
            existing.celebration_minute = detail.celebration_minute
            existing.celebration_venue = detail.celebration_venue
            existing.celebration_agenda = detail.celebration_agenda
            session.commit()
            return detail

    def remove_event_detail(self, month_key: str, branch: Optional[str] = None) -> None:
        with self._session() as session:
            query = select(EventOverrideModel).where(EventOverrideModel.month_key == month_key)
            if branch:
                query = query.where(EventOverrideModel.branch == branch)
            else:
                query = query.where(EventOverrideModel.branch.is_(None))
            row = session.scalar(query)
            if row:
                session.delete(row)
                session.commit()

    def ensure_sample_data(self, employees: Iterable[Employee]) -> None:
        with self._session() as session:
            count = session.scalar(select(EmployeeModel).limit(1))
            if count:
                return
            for employee in employees:
                session.add(
                    EmployeeModel(
                        id=employee.id,
                        employee_code=employee.employee_code,
                        name=employee.name,
                        phone_number=employee.phone_number,
                        email=employee.email,
                        branch=employee.branch,
                        department=employee.department,
                        birthday=employee.birthday,
                        hire_date=employee.hire_date,
                        do_not_contact=employee.do_not_contact,
                    )
                )
            session.commit()

    def save_employees(self, employees: List[Employee]) -> None:
        with self._session() as session:
            session.execute(text("TRUNCATE TABLE delivery_logs, rsvps, invitations, employees RESTART IDENTITY CASCADE"))
            for employee in employees:
                session.add(
                    EmployeeModel(
                        id=employee.id,
                        employee_code=employee.employee_code,
                        name=employee.name,
                        phone_number=employee.phone_number,
                        email=employee.email,
                        branch=employee.branch,
                        department=employee.department,
                        birthday=employee.birthday,
                        hire_date=employee.hire_date,
                        do_not_contact=employee.do_not_contact,
                    )
                )
            session.commit()

    def generate_invitation_id(self) -> str:
        return str(uuid.uuid4())

    def generate_log_id(self) -> str:
        return str(uuid.uuid4())

    def generate_rsvp_id(self) -> str:
        return str(uuid.uuid4())

    def list_event_details(self) -> List[EventDetail]:
        with self._session() as session:
            rows = session.scalars(select(EventOverrideModel)).all()
        return [_to_event(row) for row in rows]


