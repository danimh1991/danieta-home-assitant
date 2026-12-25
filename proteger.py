"""Cifra o recupera una exportación de Danieta en una carpeta nueva."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

REPO = Path(__file__).resolve().parent
COPY = REPO / "copia" / "danieta.bin"
FORMAT = b"Danieta-v1"


def check(folder):
    record = json.loads((folder / "inventario.json").read_bytes())
    for name, digest in record["sha256"].items():
        path = (folder / "config" / name).resolve()
        if not path.is_relative_to(folder / "config") or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(name)
    return ["inventario.json", "compose.yaml"] + ["config/" + n for n in record["sha256"]]


def seal(folder, cipher):
    data = io.BytesIO()
    with ZipFile(data, "w", ZIP_DEFLATED) as archive:
        for name in check(folder):
            archive.write(folder / name, name)
    nonce = os.urandom(12)
    blob = nonce + cipher.encrypt(nonce, data.getvalue(), FORMAT)
    COPY.parent.mkdir(exist_ok=True)
    temp = COPY.with_suffix(".tmp")
    temp.write_bytes(blob)
    temp.replace(COPY)


def restore(folder, cipher, blob):
    plain = cipher.decrypt(blob[:12], blob[12:], FORMAT)
    folder.mkdir()
    with ZipFile(io.BytesIO(plain)) as archive:
        archive.extractall(folder)
    print(len(check(folder)), "archivos recuperados")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("accion", choices=["cifrar", "recuperar"])
    parser.add_argument("clave", type=Path)
    parser.add_argument("carpeta", type=Path)
    args = parser.parse_args()
    folder = args.carpeta.resolve()
    key = args.clave.resolve()
    if any(p.is_relative_to(REPO) for p in (folder, key)) or key.is_relative_to(folder):
        parser.error("Separa la clave, la carpeta de datos y el repositorio")
    if args.accion == "cifrar":
        seal(folder, AESGCM(key.read_bytes()))
    else:
        restore(folder, AESGCM(key.read_bytes()), COPY.read_bytes())
