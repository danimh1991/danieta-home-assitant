"""Persistent state for Programador de Automatizaciones."""

from __future__ import annotations

import asyncio
from copy import deepcopy
from datetime import datetime, timezone
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import (
    HISTORY_LIMIT_DEFAULT,
    RECOVERY_WINDOW_MINUTES_DEFAULT,
    STORAGE_KEY,
    STORAGE_VERSION,
)


def _empty_data() -> dict[str, Any]:
    return {
        "settings": {
            "categories": [],
            "light_switches": [],
            "history_limit": HISTORY_LIMIT_DEFAULT,
            "recovery_window_minutes": RECOVERY_WINDOW_MINUTES_DEFAULT,
        },
        "automations": [],
        "executions": [],
        "history": [],
    }


class ProgramadorStore:
    """Serialize every material transition for restart recovery."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store[dict[str, Any]] = Store(
            hass, STORAGE_VERSION, STORAGE_KEY, atomic_writes=True
        )
        self._lock = asyncio.Lock()
        self.data: dict[str, Any] = _empty_data()

    async def async_load(self) -> None:
        loaded = await self._store.async_load()
        if not isinstance(loaded, dict):
            return
        defaults = _empty_data()
        defaults.update(loaded)
        defaults["settings"] = {**_empty_data()["settings"], **loaded.get("settings", {})}
        for key in ("automations", "executions", "history"):
            if not isinstance(defaults.get(key), list):
                defaults[key] = []
        self.data = defaults

    async def async_save(self) -> None:
        async with self._lock:
            await self._store.async_save(deepcopy(self.data))

    def automation(self, automation_id: str) -> dict[str, Any] | None:
        return next(
            (item for item in self.data["automations"] if item["id"] == automation_id),
            None,
        )

    async def async_put_automation(self, automation: dict[str, Any]) -> None:
        existing = self.automation(automation["id"])
        if existing is None:
            self.data["automations"].append(automation)
        else:
            existing.clear()
            existing.update(automation)
        await self.async_save()

    async def async_delete_automation(self, automation_id: str) -> None:
        self.data["automations"] = [
            item for item in self.data["automations"] if item["id"] != automation_id
        ]
        await self.async_save()

    async def async_set_settings(self, settings: dict[str, Any]) -> None:
        self.data["settings"] = settings
        await self.async_save()

    async def async_upsert_execution(self, execution: dict[str, Any]) -> None:
        for index, item in enumerate(self.data["executions"]):
            if item["id"] == execution["id"]:
                self.data["executions"][index] = execution
                break
        else:
            self.data["executions"].append(execution)
        await self.async_save()

    async def async_remove_execution(self, execution_id: str) -> None:
        self.data["executions"] = [
            item for item in self.data["executions"] if item["id"] != execution_id
        ]
        await self.async_save()

    async def async_add_history(self, entry: dict[str, Any]) -> None:
        entry.setdefault("finished_at", datetime.now(timezone.utc).isoformat())
        self.data["history"].insert(0, entry)
        limit = self.data["settings"].get("history_limit", HISTORY_LIMIT_DEFAULT)
        del self.data["history"][limit:]
        await self.async_save()

