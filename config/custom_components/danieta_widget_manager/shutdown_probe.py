"""All filesystem work is on a daemon. Only module, function and line are recorded."""
import json
import re
import sys
import threading
import time
from datetime import datetime, timezone
from logging.handlers import RotatingFileHandler
import logging

def frames():
    current = threading.get_ident()
    result = []
    for ident, f in sys._current_frames().items():
        if ident == current:
            continue
        chain = []
        while f and len(chain) < 14:
            module = f.f_globals.get("__name__", "")
            if isinstance(module, str) and re.fullmatch(r"[a-zA-Z0-9_.]+", module):
                chain.append(f"{module[:100]}.{f.f_code.co_name[:60]}@{f.f_lineno}")
            f = f.f_back
        if chain and not chain[0].startswith("concurrent.futures.thread._worker@"):
            result.append((ident == threading.main_thread().ident, chain))
    return sorted(result, reverse=True)[:24]


class Probe:
    def __init__(self, path, delays=(5, 15, 35, 48, 75, 120)):
        self.path = path
        self.delays = delays
        self.origin = None
        self.events = []
        self.ready = threading.Event()
        self.lock = threading.Lock()
        self.session = time.time_ns()

    def observe(self, stage):
        now = time.monotonic()
        if stage == "homeassistant_started":
            threading.Thread(target=self.write, args=([stage],), daemon=True).start()
            return
        first = self.origin is None
        if first:
            self.origin = now
        self.events.append((stage, round(now-self.origin, 3)))
        self.ready.set()
        if first:
            threading.Thread(target=self.collect, daemon=True).start()

    def collect(self):
        for delay in self.delays:
            while True:
                left = self.origin + delay - time.monotonic()
                if left <= 0:
                    break
                if self.ready.wait(left):
                    self.ready.clear()
                    self.write(self.events.copy())
            if not sys.is_finalizing():
                self.write(self.events.copy(), True)

    def write(self, stages, sample=False):
        try:
            item = dict(utc=datetime.now(timezone.utc).isoformat(), session=self.session,
                        stages=stages)
            if sample:
                item["main_and_stacks"] = frames()
            with self.lock:
                handler = RotatingFileHandler(self.path, maxBytes=524288, backupCount=2,
                                              encoding="utf-8")
                try:
                    handler.emit(logging.LogRecord("shutdown", logging.INFO, "", 0,
                                                   json.dumps(item), (), None))
                finally:
                    handler.close()
        except Exception:
            # Even an unavailable volume must not delay or abort HA shutdown.
            return


from pathlib import Path
from homeassistant import const
from homeassistant.core import callback

_LOG = logging.getLogger(__name__)
DOMAIN = "danieta_widget_manager.shutdown_probe"


def install_probe(hass):
    if DOMAIN in hass.data:
        return True
    probe = Probe(Path(hass.config.path("danieta_shutdown.log")))
    subscriptions = []

    @callback
    def observe(event):
        try:
            probe.observe(event.event_type)
        except Exception:
            _LOG.warning("No se pudo registrar la fase de cierre")

    try:
        for key in ("STARTED", "STOP", "FINAL_WRITE", "CLOSE"):
            subscriptions.append(hass.bus.async_listen_once(
                getattr(const, "EVENT_HOMEASSISTANT_" + key), observe
            ))
        hass.data[DOMAIN] = subscriptions
    except Exception:
        for remove in subscriptions:
            remove()
        _LOG.warning("DiagnÃ³stico de parada inactivo por incompatibilidad")
    return True
