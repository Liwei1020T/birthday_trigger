from __future__ import annotations

import logging
from typing import Optional

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from .invitations import InvitationService
from .hr_sync import HRSyncService

logger = logging.getLogger(__name__)


class SchedulerService:
    def __init__(
        self,
        invitation_service: Optional[InvitationService] = None,
        hr_sync_service: Optional[HRSyncService] = None,
    ) -> None:
        self.scheduler = AsyncIOScheduler()
        self.invitation_service = invitation_service or InvitationService()
        self.hr_sync_service = hr_sync_service or HRSyncService()

    def start(self) -> None:
        if self.scheduler.running:
            return

        # 1st of every month at 09:00
        self.scheduler.add_job(
            self._run_monthly_invites,
            CronTrigger(day=1, hour=9, minute=0),
            id="monthly_invites",
            replace_existing=True,
        )

        # Weekly reminders on Monday at 10:00
        self.scheduler.add_job(
            self._run_weekly_reminders,
            CronTrigger(day_of_week="mon", hour=10, minute=0),
            id="weekly_reminders",
            replace_existing=True,
        )

        # Nightly HR sync at 01:00
        self.scheduler.add_job(
            self._run_hr_sync,
            CronTrigger(hour=1, minute=0),
            id="hr_sync",
            replace_existing=True,
        )

        self.scheduler.start()

    def shutdown(self) -> None:
        if self.scheduler.running:
            self.scheduler.shutdown()

    async def _run_monthly_invites(self) -> None:
        logger.info("Running monthly invites job")
        await self.invitation_service.send_monthly_invites()

    async def _run_weekly_reminders(self) -> None:
        logger.info("Running weekly reminders job")
        await self.invitation_service.send_weekly_reminders()

    async def _run_hr_sync(self) -> None:
        logger.info("Running HR data sync job")
        await self.hr_sync_service.sync()


scheduler_service = SchedulerService()
