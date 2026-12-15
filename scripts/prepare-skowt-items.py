#!/usr/bin/env python3
"""Prepare a Skowt Genshin Impact Items ZIP for AurumAscend.

Expected source layout:
  genshin-impact/items/Whopperflower Nectar · Genshin Impact.png

Output layout:
  materials/whopperflower-nectar.png

The slug rule mirrors AurumAscend's JS toSlug() function.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import io
import re
import sys
import zipfile
from pathlib import PurePosixPath

ALLOWED_EXTENSIONS = {".png", ".webp", ".jpg", ".jpeg"}
GAME_SUFFIX = re.compile(r"\s*(?:·|\-|—)\s*genshin impact\s*$", re.IGNORECASE)
DUPLICATE_SUFFIX = re.compile(r"(?:[-_]\d+|\(\d+\))$")


def slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower().strip()).strip("-")


def validate_image(data: bytes, extension: str, member: str) -> None:
    ext = extension.lower()
    valid = True
    if ext == ".png":
        valid = data.startswith(b"\x89PNG\r\n\x1a\n")
    elif ext in {".jpg", ".jpeg"}:
        valid = data.startswith(b"\xff\xd8\xff")
    elif ext == ".webp":
        valid = len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    if not valid:
        raise ValueError(f"Image signature does not match extension: {member}")


def item_name_from_member(member: str) -> tuple[str, str] | None:
    path = PurePosixPath(member)
    parts = path.parts
    try:
        category_index = next(i for i, part in enumerate(parts) if part.lower() == "items")
    except StopIteration:
        return None
    if category_index >= len(parts) - 1 or path.suffix.lower() not in ALLOWED_EXTENSIONS:
        return None

    stem = path.stem.strip()
    # A browser/download duplicate suffix can appear either before or after
    # the trailing "· Genshin Impact" label (or as "(2)").
    stem = DUPLICATE_SUFFIX.sub("", stem).strip()
    stem = GAME_SUFFIX.sub("", stem).strip()
    stem = DUPLICATE_SUFFIX.sub("", stem).strip()
    stem = GAME_SUFFIX.sub("", stem).strip()
    slug = slugify(stem)
    return (stem, slug) if slug else None


def main() -> int:
    parser = argparse.ArgumentParser(description="Convert a Skowt Genshin Items ZIP into AurumAscend material assets.")
    parser.add_argument("archive", help="Path to genshin-impact-items.zip")
    parser.add_argument("-o", "--output", default="aurumascend-items-ready.zip", help="Prepared ZIP output path")
    args = parser.parse_args()

    candidates: dict[str, tuple[int, str, bytes, str, str]] = {}
    skipped = 0
    outside_items = 0
    notices: list[bytes] = []

    try:
        with zipfile.ZipFile(args.archive, "r") as source:
            for info in source.infolist():
                if info.is_dir():
                    continue
                filename = PurePosixPath(info.filename).name
                if filename.lower() in {"notice.txt", "license.txt"}:
                    notices.append(source.read(info))
                    continue
                mapped = item_name_from_member(info.filename)
                if mapped is None:
                    if "/items/" in info.filename.lower() or info.filename.lower().startswith("items/"):
                        skipped += 1
                    else:
                        outside_items += 1
                    continue

                item_name, slug = mapped
                extension = PurePosixPath(info.filename).suffix.lower()
                data = source.read(info)
                if not data:
                    skipped += 1
                    continue
                validate_image(data, extension, info.filename)
                # Repeated Skowt filenames may refer to the same material.
                # Keep the largest image for a slug to avoid duplicate registry rows.
                current = candidates.get(slug)
                if current is None or len(data) > current[0]:
                    candidates[slug] = (len(data), info.filename, data, extension, item_name)

    except zipfile.BadZipFile:
        print("The source file is not a valid ZIP archive.", file=sys.stderr)
        return 2
    except OSError as error:
        print(f"Cannot read source archive: {error}", file=sys.stderr)
        return 2
    except ValueError as error:
        print(f"Archive validation failed: {error}", file=sys.stderr)
        return 2

    if not candidates:
        print("No images were found under an 'items' folder. Check that this is the Skowt Genshin Impact Items ZIP.", file=sys.stderr)
        return 2

    manifest = io.StringIO(newline="")
    writer = csv.writer(manifest)
    writer.writerow(["material_slug", "item_name", "source_filename", "extension", "file_size", "sha256"])
    for slug, (_, source_name, data, extension, item_name) in sorted(candidates.items()):
        writer.writerow([slug, item_name, source_name, extension, len(data), hashlib.sha256(data).hexdigest()])

    instructions = (
        "AurumAscend — Skowt Items import\n\n"
        f"Prepared image files: {len(candidates)}\n"
        "Each image is stored as materials/<slug>.<extension>. The slug mirrors\n"
        "the material-name matching in js/app.js. The uploader registers each\n"
        "image in public.aa_assets as owner_type=material, asset_type=icon.\n\n"
        "Source: https://skowt.cc/games/genshin-impact/items\n"
        "Keep NOTICE.txt and follow the publisher's applicable fan-content terms.\n"
    )

    with zipfile.ZipFile(args.output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as output:
        for slug, (_, _, data, extension, _) in sorted(candidates.items()):
            output.writestr(f"materials/{slug}{extension}", data)
        output.writestr("manifest.csv", manifest.getvalue().encode("utf-8"))
        output.writestr("UPLOAD-INSTRUCTIONS.txt", instructions.encode("utf-8"))
        if notices:
            output.writestr("NOTICE.txt", notices[0])

    payload_mb = sum(item[0] for item in candidates.values()) / (1024 * 1024)
    seen: set[str] = set()
    duplicate_count = 0
    with zipfile.ZipFile(args.archive, "r") as source:
        for info in source.infolist():
            mapped = item_name_from_member(info.filename)
            if not mapped:
                continue
            if mapped[1] in seen:
                duplicate_count += 1
            seen.add(mapped[1])

    print(f"Prepared {len(candidates)} material image files.")
    print(f"Unique material keys: {len(candidates)}")
    print(f"Duplicate-name files skipped: {duplicate_count}")
    print(f"Non-image/outside-items entries skipped: {outside_items + skipped}")
    print(f"Original image payload: {payload_mb:.2f} MiB")
    print(f"Output: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
