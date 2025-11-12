from __future__ import annotations

import random
from datetime import datetime, date
from uuid import uuid4

from backend.app.db import init_db
from backend.app.models.domain import Channel, DeliveryLog, Employee, Invitation, RSVPStatus
from backend.app.repositories import repository


BRANCHES = ["HQ", "East Plant", "West Hub", "South Campus"]
DEPARTMENTS = ["Engineering", "Finance", "Operations", "Sales", "People", "Logistics"]
FIRST_NAMES = [
    "Alice", "Brian", "Carmen", "Derrick", "Esther", "Felix", "Grace", "Henry", "Ivy", "Jonah",
    "Keiko", "Lena", "Marcus", "Nina", "Oscar", "Priya", "Quentin", "Riya", "Steven", "Tara",
    "Uri", "Vera", "Will", "Xena", "Yusuf", "Zoe"
]
LAST_NAMES = [
    "Johnson", "Lee", "Diaz", "Wong", "Park", "Olsen", "Singh", "Chen", "Kumar", "Nakamura",
    "Peterson", "Martinez", "Ahmed", "Baker", "Gonzalez", "Hall", "Morris", "Young"
]


def build_month_key(offset: int) -> str:
    today = datetime.utcnow()
    year = today.year + ((today.month - 1 + offset) // 12)
    month = ((today.month - 1 + offset) % 12) + 1
    return f"{year:04d}-{month:02d}"


def build_employee(index: int) -> Employee:
    first = FIRST_NAMES[index % len(FIRST_NAMES)]
    last = LAST_NAMES[(index // len(FIRST_NAMES)) % len(LAST_NAMES)]
    name = f"{first} {last}"
    branch = BRANCHES[index % len(BRANCHES)]
    department = DEPARTMENTS[index % len(DEPARTMENTS)]
    birthday = date(1990 + (index % 10), ((index % 12) + 1), ((index % 27) + 1))
    hire_date = date(2015 + (index % 6), ((index % 12) + 1), ((index % 27) + 1))
    return Employee(
        id=f"emp-{index:03d}",
        employee_code=f"E{index + 100:03d}",
        name=name,
        branch=branch,
        department=department,
        phone_number=f"+1555{index:04d}",
        email=f"{first.lower()}.{last.lower()}@example.com",
        birthday=birthday,
        hire_date=hire_date,
        do_not_contact=False,
    )


def seed_data() -> None:
    init_db()

    employees = [build_employee(i) for i in range(1, 51)]
    repository.save_employees(employees)

    invitations = []
    for offset in range(0, 2):
        month_key = build_month_key(offset)
        for employee in employees:
            invitation = Invitation(
                id=str(uuid4()),
                employee_id=employee.id,
                month_key=month_key,
                created_at=datetime.utcnow(),
            )
            invitations.append(invitation)
            repository.upsert_invitation(invitation)

    for invitation in invitations:
        log = DeliveryLog(
            id=str(uuid4()),
            invitation_id=invitation.id,
            channel=Channel.SMS,
            status="sent",
            detail=None,
            created_at=datetime.utcnow(),
        )
        repository.log_delivery(log)

    print("Seeded 50 employees and invitations for the next two months.")


if __name__ == "__main__":
    seed_data()
