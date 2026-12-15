#!/usr/bin/env python3
"""Verify the supplied weapon image packs map to stable, transparent-art registry paths."""
from __future__ import annotations

import importlib.util
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "upload-asset-archive.py"
SPEC = importlib.util.spec_from_file_location("upload_asset_archive", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)

EXPECTED = {
    "genshin-weapon-icon-2.zip": 300,
    "weapon-icon-3.zip": 40,
    "weapon-icons.zip": 300,
}
found: set[str] = set()
total = 0

for archive_name, minimum in EXPECTED.items():
    archive_path = ROOT / archive_name
    assert archive_path.is_file(), f"Missing weapon image archive: {archive_name}"
    normalized_count = 0
    with ZipFile(archive_path) as archive:
        for entry in archive.infolist():
            if entry.is_dir():
                continue
            normalized = MODULE.normalize_weapon_archive_path(entry.filename)
            if not normalized:
                continue
            assert MODULE.ALLOWED_PATH.fullmatch(normalized), normalized
            normalized_count += 1
            found.add(normalized)
    assert normalized_count >= minimum, (
        f"{archive_name}: expected at least {minimum} supported images, "
        f"found {normalized_count}"
    )
    total += normalized_count
    print(f"{archive_name}: {normalized_count} weapon images recognized")

required = {
    "weapons/silverdawn/artwork.webp",
    "weapons/silverdawn/icon.webp",
    "weapons/silverdawn/icon.png",
    "weapons/torrents-of-spring/icon.png",
    "weapons/torrents-of-spring/icon.webp",
    "weapons/torrents-of-spring/artwork.webp",
}
missing = required - found
assert not missing, f"Beta signature weapon art missing from archives: {sorted(missing)}"
assert not any("/wish." in path for path in found), "Wish images with a backdrop must not be used as weapon artwork"
assert MODULE.slugify_weapon_name("Sacrificer's Staff") == "sacrificers-staff"
print(f"Verified {total} source images and transparent/default image mappings for Silverdawn and Torrents of Spring.")
