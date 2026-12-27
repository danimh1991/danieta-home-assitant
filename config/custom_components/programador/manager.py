"""Application layer for CRUD, scheduling, execution and validation."""

from __future__ import annotations

from copy import deepcopy
from datetime import datetime, timezone
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er

from .const import EVENT_CHANGED
from .executor import ExecutionEngine
from .vacation import VacationController
from .inventory import Inventory
from .scheduler import ProgramadorScheduler
from .storage import ProgramadorStore
from .validation import (
    ValidationError,
    copy_for_duplicate,
    validate_automation,
    validate_automation_batch,
    validate_settings,
)


class ProgramadorManager:
    """Own the complete Programador runtime."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.store = ProgramadorStore(hass)
        self.inventory = Inventory(hass, lambda: self.store.data["settings"])
        self.executor = ExecutionEngine(hass, self.store, self.inventory)
        self.vacation = VacationController(self)
        self.executor.vacation = self.vacation
        self.scheduler = ProgramadorScheduler(hass, self.store, self.async_run)

    async def async_setup(self) -> None:
        await self.store.async_load()
        if self.hass.data.get('danieta_config'):
            from .danieta_migration import migrate
            if migrate(self.store.data):
                await self.store.async_save()
        await self.vacation.start()
        await self.executor.async_resume()
        await self.scheduler.async_start()

    async def async_shutdown(self) -> None:
        await self.scheduler.async_shutdown()
        await self.vacation.stop()
        await self.executor.async_shutdown()

    def _notify(self, change: str) -> None:
        self.hass.bus.async_fire(EVENT_CHANGED, {"change": change})

    def public_data(self) -> dict[str, Any]:
        running = {
            execution["automation_id"]: execution["id"]
            for execution in self.store.data["executions"]
        }
        automations = deepcopy(self.store.data["automations"])
        for item in automations:
            item["scope"] = item.get("scope", "always")
            item["vacation_block"] = self.vacation.block(item)
            item["running"] = item["id"] in running
            item["execution_id"] = running.get(item["id"])
            if item.get("expose_button"):
                item["button_entity_id"] = er.async_get(self.hass).async_get_entity_id(
                    "button", "programador", f"automation_{item['id']}"
                )
        return {
            "vacation": self.vacation.public(),
            "automations": automations,
            "settings": deepcopy(self.store.data["settings"]),
            "history": deepcopy(self.store.data["history"]),
        }

    async def _validate_live(
        self, automation: dict[str, Any], *, require_available: bool = False
    ) -> None:
        for action in automation["actions"]:
            self.inventory.validate_action(
                action, require_available=require_available
            )

    async def async_create(self, raw: dict[str, Any]) -> dict[str, Any]:
        automation = validate_automation(raw)
        await self._validate_live(automation)
        automation.update(
            created_at=datetime.now(timezone.utc).isoformat(), updated_at=_utcnow()
        )
        await self.store.async_put_automation(automation)
        await self.scheduler.async_refresh_all()
        self._notify("created")
        return deepcopy(automation)

    async def async_import(self, raw: list[dict[str, Any]]) -> dict[str, Any]:
        """Validate a complete batch before persisting any item."""
        automations = validate_automation_batch(raw)
        for automation in automations:
            await self._validate_live(automation)
        now = _utcnow()
        for automation in automations:
            automation.update(created_at=now, updated_at=now)
        self.store.data["automations"].extend(automations)
        await self.store.async_save()
        await self.scheduler.async_refresh_all()
        self._notify("imported")
        return {"created": len(automations), "automations": deepcopy(automations)}

    async def async_update(
        self, automation_id: str, raw: dict[str, Any]
    ) -> dict[str, Any]:
        existing = self.store.automation(automation_id)
        if existing is None:
            raise ValidationError("La automatización no existe")
        automation = validate_automation(
            {"expose_button": existing.get("expose_button", False), "scope": existing.get("scope", "always"), **raw},
            existing_id=automation_id,
        )
        await self._validate_live(automation)
        automation["created_at"] = existing.get("created_at", _utcnow())
        automation["updated_at"] = _utcnow()
        automation["last_run"] = existing.get("last_run")
        automation["next_run"] = existing.get("next_run")
        await self.store.async_put_automation(automation)
        await self.scheduler.async_refresh_all()
        self._notify("updated")
        return deepcopy(automation)

    async def async_delete(self, automation_id: str) -> None:
        if automation_id in self.executor.automation_locks:
            raise ValidationError("No se puede borrar una automatización en ejecución")
        if self.store.automation(automation_id) is None:
            raise ValidationError("La automatización no existe")
        await self.store.async_delete_automation(automation_id)
        await self.scheduler.async_refresh_all()
        self._notify("deleted")

    async def async_duplicate(self, automation_id: str) -> dict[str, Any]:
        existing = self.store.automation(automation_id)
        if existing is None:
            raise ValidationError("La automatización no existe")
        duplicate = copy_for_duplicate(existing)
        duplicate.update(created_at=_utcnow(), updated_at=_utcnow())
        await self.store.async_put_automation(duplicate)
        await self.scheduler.async_refresh_all()
        self._notify("duplicated")
        return deepcopy(duplicate)

    async def async_set_enabled(
        self, automation_id: str, enabled: bool
    ) -> dict[str, Any]:
        existing = self.store.automation(automation_id)
        if existing is None:
            raise ValidationError("La automatización no existe")
        if enabled and existing["schedule"]["type"] == "manual":
            raise ValidationError("Una acción manual no tiene horario activo")
        if enabled:
            await self._validate_live(existing)
        existing["enabled"] = enabled
        existing["updated_at"] = _utcnow()
        await self.store.async_save()
        await self.scheduler.async_refresh_all()
        self._notify("enabled")
        return deepcopy(existing)

    async def async_run(
        self,
        automation_id: str,
        source: str,
        *,
        scheduled_for: str | None = None,
        user_id: str | None = None,
    ) -> dict[str, Any]:
        automation = self.store.automation(automation_id)
        if automation is None:
            raise ValidationError("La automatización no existe")
        reason = self.vacation.block(automation)
        if not reason and source == "recovery" and scheduled_for:
            reason = self.vacation.historical_block(automation, scheduled_for)
        if reason:
            await self.executor._record_skipped(automation, source, reason)
            return {"started": False, "reason": reason}
        # The executor validates each device separately and records partial results.
        result = await self.executor.async_start(
            automation,
            source,
            scheduled_for=scheduled_for,
            user_id=user_id,
        )
        if result["started"]:
            automation["last_run"] = _utcnow()
            await self.store.async_save()
        self._notify("execution")
        return result

    async def async_settings(self, raw: dict[str, Any]) -> dict[str, Any]:
        if self.executor.tasks:
            raise ValidationError(
                "Espera a que terminen las ejecuciones antes de cambiar la configuración"
            )
        settings = validate_settings(raw)
        current_switches = {
            state.entity_id for state in self.hass.states.async_all("switch")
        }
        invalid = [
            item for item in settings["light_switches"] if item not in current_switches
        ]
        if invalid:
            raise ValidationError("Interruptores inexistentes: " + ", ".join(invalid))
        old_settings = self.store.data["settings"]
        self.store.data["settings"] = settings
        try:
            for automation in self.store.data["automations"]:
                await self._validate_live(automation)
        except ValidationError:
            self.store.data["settings"] = old_settings
            raise
        await self.store.async_set_settings(settings)
        await self.scheduler.async_refresh_all()
        self._notify("settings")
        return deepcopy(settings)


def _utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()

