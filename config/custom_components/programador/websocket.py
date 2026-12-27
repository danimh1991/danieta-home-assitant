"""Authenticated WebSocket API; vacation management is open to all authenticated users."""

from __future__ import annotations

from typing import Any

import probatio

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .const import DATA_MANAGER, DOMAIN
from .manager import ProgramadorManager
from .validation import ValidationError


def _manager(hass: HomeAssistant) -> ProgramadorManager:
    return hass.data[DOMAIN][DATA_MANAGER]


def _error(connection: websocket_api.ActiveConnection, msg: dict[str, Any], err: Exception) -> None:
    connection.send_error(msg["id"], "invalid_format", str(err))


@callback
def async_setup(hass: HomeAssistant) -> None:
    for command in (
        ws_list,
        ws_inventory,
        ws_create,
        ws_import,
        ws_update,
        ws_delete,
        ws_duplicate,
        ws_set_enabled,
        ws_run,
        ws_settings,
        ws_vacation,
    ):
        websocket_api.async_register_command(hass, command)


@websocket_api.websocket_command({probatio.Required("type"): "programador/list"})
@websocket_api.async_response
async def ws_list(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    connection.send_result(msg["id"], _manager(hass).public_data())


@websocket_api.websocket_command({probatio.Required("type"): "programador/inventory"})
@websocket_api.async_response
async def ws_inventory(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    inventory = _manager(hass).inventory
    connection.send_result(
        msg["id"], {"entities": inventory.entities(), "areas": inventory.areas(), "groups": inventory.groups()}
    )


@websocket_api.require_admin
@websocket_api.websocket_command(
    {probatio.Required("type"): "programador/create", probatio.Required("automation"): dict}
)
@websocket_api.async_response
async def ws_create(hass, connection, msg) -> None:
    try:
        result = await _manager(hass).async_create(msg["automation"])
    except ValidationError as err:
        _error(connection, msg, err)
        return
    connection.send_result(msg["id"], result)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {probatio.Required("type"): "programador/import", probatio.Required("automations"): list}
)
@websocket_api.async_response
async def ws_import(hass, connection, msg) -> None:
    try:
        result = await _manager(hass).async_import(msg["automations"])
    except ValidationError as err:
        _error(connection, msg, err)
        return
    connection.send_result(msg["id"], result)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        probatio.Required("type"): "programador/update",
        probatio.Required("automation_id"): str,
        probatio.Required("automation"): dict,
    }
)
@websocket_api.async_response
async def ws_update(hass, connection, msg) -> None:
    try:
        result = await _manager(hass).async_update(msg["automation_id"], msg["automation"])
    except ValidationError as err:
        _error(connection, msg, err)
        return
    connection.send_result(msg["id"], result)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {probatio.Required("type"): "programador/delete", probatio.Required("automation_id"): str}
)
@websocket_api.async_response
async def ws_delete(hass, connection, msg) -> None:
    try:
        await _manager(hass).async_delete(msg["automation_id"])
    except ValidationError as err:
        _error(connection, msg, err)
        return
    connection.send_result(msg["id"], {})


@websocket_api.require_admin
@websocket_api.websocket_command(
    {probatio.Required("type"): "programador/duplicate", probatio.Required("automation_id"): str}
)
@websocket_api.async_response
async def ws_duplicate(hass, connection, msg) -> None:
    try:
        result = await _manager(hass).async_duplicate(msg["automation_id"])
    except ValidationError as err:
        _error(connection, msg, err)
        return
    connection.send_result(msg["id"], result)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        probatio.Required("type"): "programador/set_enabled",
        probatio.Required("automation_id"): str,
        probatio.Required("enabled"): bool,
    }
)
@websocket_api.async_response
async def ws_set_enabled(hass, connection, msg) -> None:
    try:
        result = await _manager(hass).async_set_enabled(msg["automation_id"], msg["enabled"])
    except ValidationError as err:
        _error(connection, msg, err)
        return
    connection.send_result(msg["id"], result)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {probatio.Required("type"): "programador/run", probatio.Required("automation_id"): str}
)
@websocket_api.async_response
async def ws_run(hass, connection, msg) -> None:
    try:
        result = await _manager(hass).async_run(
            msg["automation_id"], "manual", user_id=connection.user.id
        )
    except ValidationError as err:
        _error(connection, msg, err)
        return
    connection.send_result(msg["id"], result)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {probatio.Required("type"): "programador/settings", probatio.Required("settings"): dict}
)
@websocket_api.async_response
async def ws_settings(hass, connection, msg) -> None:
    try:
        result = await _manager(hass).async_settings(msg["settings"])
    except ValidationError as err:
        _error(connection, msg, err)
        return
    connection.send_result(msg["id"], result)



@websocket_api.websocket_command({probatio.Required("type"): "programador/vacation", probatio.Required("operation"): str, probatio.Optional("config"): dict})
@websocket_api.async_response
async def ws_vacation(hass, connection, msg):
    # A routine's permanent scope belongs to the admin editor.
    if msg['operation'] == 'scope' and not connection.user.is_admin:
        connection.send_error(msg['id'], 'unauthorized', 'El ámbito se edita en el Programador como administrador')
        return
    try:
        result = await _manager(hass).vacation.command(msg["operation"], msg.get("config", {}))
    except (ValueError, TypeError, KeyError) as err:
        _error(connection, msg, err)
        return
    connection.send_result(msg["id"], result)
