"""Constants for Programador de Automatizaciones."""

from typing import Final

DOMAIN: Final = "programador"
TITLE: Final = "Programador de Automatizaciones"
VERSION: Final = "1.4.0"
STORAGE_KEY: Final = "programador"
STORAGE_VERSION: Final = 1
DATA_MANAGER: Final = "manager"
DATA_WS_REGISTERED: Final = "ws_registered"
EVENT_CHANGED: Final = "programador_changed"
FUNCTIONAL_TYPES: Final = (
    "light",
    "climate",
    "fan",
    "cover",
    "switch",
    "script",
    "scene",
)
HISTORY_LIMIT_DEFAULT: Final = 250
RECOVERY_WINDOW_MINUTES_DEFAULT: Final = 720

