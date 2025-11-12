from datetime import date
from typing import List

from typing import Optional

from ..models.domain import Employee
from ..utils.dates import current_month_key


def employees_for_month(employees: List[Employee], month_key: str | None = None) -> List[Employee]:
    """Return employees whose birthday or work anniversary falls in the given month."""
    month_key = month_key or current_month_key()
    month = month_key.split("-")[1]

    def matches(emp: Employee) -> bool:
        return emp.birthday.strftime("%m") == month or milestone_year(emp, month_key) is not None

    return [emp for emp in employees if matches(emp) and not emp.do_not_contact]


def milestone_year(emp: Employee, month_key: str) -> Optional[int]:
    target_month = month_key.split("-")[1]
    if emp.hire_date.strftime("%m") != target_month:
        return None

    years = _years_between(emp.hire_date, month_key)
    if years in {3, 5, 10, 15, 20}:
        return years
    return None


def _years_between(start: date, month_key: str) -> int:
    year = int(month_key.split("-")[0])
    return year - start.year
