"""Exportación local de código para revisar antes de versionar."""
import argparse
import hashlib
import json
import re
from pathlib import Path
import shutil

COMPONENTS = ("casa_3d_workspace", "danieta_config", "danieta_mandos",
              "danieta_roomba", "danieta_widget_manager", "programador")
ROOT = (".HA_VERSION", "configuration.yaml", "automations.yaml", "scripts.yaml",
        "scenes.yaml", "google_assistant.yaml")


def files(root):
    for name in ("plano_casa.png", "plano_casa_horizontal.png.png"):
        yield root / "www" / name
    yaml = (root / "configuration.yaml").read_text(encoding="utf-8-sig")
    for path in sorted(set(re.findall(r"/local/(community/[\w-]+/[\w.-]+\.js)", yaml))):
        yield root / "www" / path
    for name in ROOT:
        yield root / name
    for folder, pattern in (("dashboards", "*.yaml"), ("packages", "*.yaml"),
                            ("custom_templates", "*.jinja"), ("www", "*.js"),
                            ("snippets", "*.example")):
        yield from (root / folder).glob(pattern)
    yield from (root / "blueprints").rglob("*.yaml")
    for name in COMPONENTS:
        folder = root / "custom_components" / name
        yield folder / "manifest.json"
        for pattern in ("*.py", "services.yaml", "strings.json", "translations/*.json"):
            yield from folder.glob(pattern)


def export(root, dest):
    root, dest = root.resolve(strict=True), dest.resolve()
    if dest.is_relative_to(root):
        raise ValueError("El destino debe quedar fuera de /config")
    dest.mkdir()
    hashes = {}
    for src in sorted(files(root)):
        rel = src.relative_to(root)
        if src.resolve(strict=True) != src or "secret" in src.name.lower():
            raise ValueError(rel)
        target = dest / "config" / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, target)
        digest = hashlib.sha256(target.read_bytes()).hexdigest()
        if digest != hashlib.sha256(src.read_bytes()).hexdigest():
            raise ValueError(rel)
        hashes[rel.as_posix()] = digest
    versions = {}
    for manifest in sorted((root / "custom_components").glob("*/manifest.json")):
        versions[manifest.parent.name] = json.loads(manifest.read_bytes()).get("version")
    shutil.copyfile(root.parent / "compose.yaml", dest / "compose.yaml")
    record = dict(components=versions, sha256=hashes)
    (dest / "inventario.json").write_text(json.dumps(record, indent=2) + "\n", encoding="utf8")
    print(len(hashes), "archivos verificados")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config", type=Path)
    parser.add_argument("destino_nuevo", type=Path)
    args = parser.parse_args()
    export(args.config, args.destino_nuevo)
