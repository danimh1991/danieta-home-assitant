"""Pure scheduling calculations, kept separate for deterministic tests."""

from __future__ import annotations

from datetime import datetime, time, timedelta, timezone, tzinfo
from typing import Any


def _parse_hhmm(value: str) -> time:
    """Parse an already validated HH:MM value."""
    hour, minute = (int(part) for part in value.split(":"))
    return time(hour, minute)


def _valid_local(candidate: datetime, zone: tzinfo) -> bool:
    """Reject imaginary local times around DST transitions."""
    roundtrip = candidate.astimezone(timezone.utc).astimezone(zone)
    return (
        candidate.replace(tzinfo=None) == roundtrip.replace(tzinfo=None)
        and candidate.fold == roundtrip.fold
    )


def _local_candidates(day: datetime, minute_of_day: int, zone: tzinfo) -> list[datetime]:
    """Return real instants for a local wall-clock minute, including both DST folds."""
    naive = datetime.combine(
        day.date(), time(minute_of_day // 60, minute_of_day % 60)
    )
    results: list[datetime] = []
    for fold in (0, 1):
        candidate = naive.replace(tzinfo=zone, fold=fold)
        if _valid_local(candidate, zone) and all(
            candidate.utcoffset() != existing.utcoffset() for existing in results
        ):
            results.append(candidate)
    return results


def _schedule_minutes(schedule: dict[str, Any]) -> list[int]:
    if schedule["type"] == "times":
        return sorted(
            {
                parsed.hour * 60 + parsed.minute
                for parsed in (_parse_hhmm(value) for value in schedule["times"])
            }
        )
    interval = int(schedule["interval_minutes"])
    offset = int(schedule.get("offset_minutes", 0))
    return list(range(offset, 24 * 60, interval))


def next_occurrence(
    after: datetime, schedule: dict[str, Any], zone: tzinfo
) -> datetime | None:
    """Return the first scheduled UTC instant strictly after ``after``."""
    if after.tzinfo is None:
        raise ValueError("after must be timezone-aware")
    if schedule["type"] == "once":
        at = datetime.fromisoformat(schedule["at"]).astimezone(timezone.utc)
        return at if at > after else None
    if schedule["type"] == "manual":
        return None
    after_utc = after.astimezone(timezone.utc)
    local_after = after_utc.astimezone(zone)
    weekdays = set(schedule.get("weekdays", range(7)))
    minutes = _schedule_minutes(schedule)
    for day_offset in range(0, 9):
        day = local_after + timedelta(days=day_offset)
        if day.weekday() not in weekdays:
            continue
        candidates = sorted(
            (
                item
                for minute in minutes
                for item in _local_candidates(day, minute, zone)
            ),
            key=lambda item: item.astimezone(timezone.utc),
        )
        for candidate in candidates:
            candidate_utc = candidate.astimezone(timezone.utc)
            if candidate_utc > after_utc:
                return candidate_utc
    return None


def is_due_within(
    expected_iso: str | None, now: datetime, window_minutes: int
) -> bool:
    """Return whether a persisted next run is eligible for one catch-up run."""
    if not expected_iso:
        return False
    expected = datetime.fromisoformat(expected_iso)
    if expected.tzinfo is None or now.tzinfo is None:
        return False
    age = now.astimezone(timezone.utc) - expected.astimezone(timezone.utc)
    return timedelta(0) <= age <= timedelta(minutes=window_minutes)

