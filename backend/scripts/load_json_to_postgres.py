from __future__ import annotations

from backend.app.db import init_db
from backend.app.models.domain import RSVPStatus
from backend.app.repositories import repository
from backend.app.repositories.json_store import JsonDataRepository


def main() -> None:
    print("Initializing Postgres schema...")
    init_db()

    print("Reading legacy JSON data...")
    json_repo = JsonDataRepository()

    print("Saving employees...")
    employees = json_repo.list_employees()
    repository.save_employees(employees)

    print("Loading invitations...")
    invitations = json_repo.list_invitations()
    for invitation in invitations:
        repository.upsert_invitation(invitation)

    print("Loading RSVPs...")
    for rsvp in json_repo.list_rsvps():
        invitation_status = RSVPStatus.ATTENDING if rsvp.attending else RSVPStatus.NOT_ATTENDING
        repository.save_rsvp(rsvp, invitation_status)

    print("Loading delivery logs...")
    data_logs = []
    for invitation in invitations:
        data_logs.extend(json_repo.list_delivery_logs(invitation.id))
    for log in data_logs:
        repository.log_delivery(log)

    print("Loading event overrides...")
    for detail in json_repo.list_event_details():
        repository.upsert_event_detail(detail)

    print("Data load complete.")


if __name__ == "__main__":
    main()
