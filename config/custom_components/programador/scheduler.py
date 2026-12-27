"""One-shot clock scheduler with persisted next runs and catch-up recovery."""

from __future__ import annotations

from datetime import datetime, timezone
import logging
from typing import Any, Awaitable, Callable

from homeassistant.core import CALLBACK_TYPE, HomeAssistant
from homeassistant.helpers.event import async_track_point_in_utc_time
from homeassistant.util import dt as dt_util

from .schedule_math import is_due_within, next_occurrence
from .storage import ProgramadorStore

_LOGGER = logging.getLogger(__name__)


class ProgramadorScheduler:
    """Schedule the next occurrence of every enabled automation."""

    def __init__(
        self,
        hass: HomeAssistant,
        store: ProgramadorStore,
        run_callback: Callable[..., Awaitable[dict[str, Any]]],
    ) -> None:
        self.hass = hass
        self.store = store
        self._run_callback = run_callback
        self._timers: dict[str, CALLBACK_TYPE] = {}

    async def async_start(self) -> None:
        now = datetime.now(timezone.utc)
        recovery_window = self.store.data["settings"]["recovery_window_minutes"]
        due: list[tuple[dict[str, Any], str]] = []
        for automation in self.store.data["automations"]:
            if automation["enabled"] and automation["schedule"]["type"] != "manual" and is_due_within(
                automation.get("next_run"), now, recovery_window
            ):
                due.append((automation, automation["next_run"]))
        await self.async_refresh_all(now)
        for automation, scheduled_for in due:
            if automation["schedule"]["type"] == "once":
                automation["enabled"] = False
                await self.store.async_save()
            self.hass.async_create_background_task(
                self._run_callback(
                    automation["id"], "recovery", scheduled_for=scheduled_for
                ),
                f"programador catch-up {automation['id']}",
                eager_start=True,
            )

    async def async_refresh_all(self, after: datetime | None = None) -> None:
        for cancel in self._timers.values():
            cancel()
        self._timers.clear()
        reference = after or datetime.now(timezone.utc)
        changed = False
        for automation in self.store.data["automations"]:
            old = automation.get("next_run")
            if automation["enabled"] and automation["schedule"]["type"] != "manual":
                next_run = next_occurrence(
                    reference,
                    automation["schedule"],
                    dt_util.get_time_zone(self.hass.config.time_zone),
                )
                automation["next_run"] = next_run.isoformat() if next_run else None
                if not next_run and automation["schedule"]["type"] == "once":
                    automation["enabled"] = False
                    changed = True
                if next_run:
                    self._timers[automation["id"]] = async_track_point_in_utc_time(
                        self.hass,
                        self._make_handler(automation["id"], next_run.isoformat()),
                        next_run,
                    )
            else:
                automation["next_run"] = None
            changed = changed or old != automation.get("next_run")
        if changed:
            await self.store.async_save()

    def _make_handler(self, automation_id: str, scheduled_for: str):
        async def _handle(_: datetime) -> None:
            self._timers.pop(automation_id, None)
            automation = self.store.automation(automation_id)
            if automation is None or not automation["enabled"] or automation["schedule"]["type"] == "manual":
                return
            if automation["schedule"]["type"] == "once":
                automation["enabled"] = False
                await self.store.async_save()
            await self._run_callback(
                automation_id, "schedule", scheduled_for=scheduled_for
            )
            automation["last_run"] = datetime.now(timezone.utc).isoformat()
            await self.async_refresh_all()

        return _handle

    async def async_shutdown(self) -> None:
        for cancel in self._timers.values():
            cancel()
        self._timers.clear()

