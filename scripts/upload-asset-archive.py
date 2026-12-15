#!/usr/bin/env python3
"""
Upload a prepared AurumAscend asset ZIP to Supabase Storage and register it in aa_assets.

The archive must contain paths such as:
  characters/furina/splash-art.webp
  materials/whopperflower-nectar.webp
  elements/hydro.webp
  weapons/silverdawn.webp
  weapons/torrents-of-spring/artwork.webp

Required environment:
  SUPABASE_URL
  SUPABASE_SECRET_KEY  (server-side secret key; never put it in frontend files)
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import PurePosixPath

BUCKET_DEFAULT = "aurum-assets"
ALLOWED_PATH = re.compile(
    r"^(?:characters/[a-z0-9-]+/[a-z0-9-]+\.(?:webp|png|jpe?g)|"
    r"materials/[a-z0-9-]+\.(?:webp|png|jpe?g)|"
    r"elements/[a-z0-9-]+\.(?:webp|png|jpe?g)|"
    r"weapons/[a-z0-9-]+(?:/(?:artwork|transparent-art|cutout|icon|full|wish|splash-art|ascended-icon|portrait))?\.(?:webp|png|jpe?g))$",
    re.IGNORECASE,
)
WEAPON_ARCHIVE_ROOTS = {"weapon-icons", "genshin-weapon-icon-2", "weapon-icon-3"}
SOURCE_URLS = {
    "skowt.cc": "https://skowt.cc/games/genshin-impact/splash-art",
    "skowt-items": "https://skowt.cc/games/genshin-impact/items",
    "gachabase": "https://gi.gachabase.net/inventory/upgrade-materials/beta?lang=en",
    "gachabase-weapons": "https://gi.gachabase.net/weapons/beta?lang=en",
    "weapon-archive": "https://gi.gachabase.net/weapons/beta?lang=en",
}



def slugify_weapon_name(value: str) -> str:
    """Convert weapon display names from the supplied image packs to API-style keys."""
    ascii_name = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii").lower()
    ascii_name = re.sub(r"[’'\u2018\u2019`]", "", ascii_name)
    return re.sub(r"[^a-z0-9]+", "-", ascii_name).strip("-")


def normalize_weapon_archive_path(path: str) -> str | None:
    """
    Convert the image packs' descriptive filenames into stable registry paths.

    Examples:
      weapon-icons/Silverdawn · Genshin Impact.png
        -> weapons/silverdawn/icon.png
      genshin-weapon-icon-2/Silverdawn.webp
        -> weapons/silverdawn/artwork.webp
      weapon-icons/torrents-of-spring-splash-art.webp
        -> weapons/torrents-of-spring/artwork.webp
      weapon-icon-3/Royal Greatsword · Awakened icon · Genshin Impact.png
        -> weapons/royal-greatsword/ascended-icon.png
    """
    parts = PurePosixPath(path).parts
    if len(parts) != 2 or parts[0].lower() not in WEAPON_ARCHIVE_ROOTS:
        return None

    filename = parts[1]
    extension = PurePosixPath(filename).suffix.lower()
    if extension not in {".webp", ".png", ".jpg", ".jpeg"}:
        return None
    stem = filename[:-len(extension)]

    if " · " in stem:
        name, *descriptors = [part.strip() for part in stem.split(" · ")]
        descriptor = " ".join(descriptors).lower()
        if "wish art" in descriptor:
            return None
        elif "awakened icon" in descriptor:
            asset_type = "ascended-icon"
        elif "genshin impact" in descriptor or not descriptor:
            asset_type = "icon"
        else:
            return None
    else:
        suffix = re.fullmatch(r"(.+?)-(splash-art|ascended-icon|awakened-icon|icon|wish|artwork|cutout|transparent-art)", stem, re.IGNORECASE)
        if suffix:
            name, marker = suffix.groups()
            marker = marker.lower()
            asset_type = "artwork" if marker == "splash-art" else (
                "ascended-icon" if marker in {"ascended-icon", "awakened-icon"} else marker
            )
        else:
            name = stem
            asset_type = "artwork" if extension == ".webp" else "icon"

    weapon_id = slugify_weapon_name(name)
    if not weapon_id:
        return None
    return f"weapons/{weapon_id}/{asset_type}{extension}"

def headers(api_key: str, content_type: str | None = None) -> dict[str, str]:
    result = {"apikey": api_key}
    # Legacy service_role keys are JWTs. sb_secret_* keys are sent as apikey.
    if api_key.startswith("eyJ"):
        result["Authorization"] = f"Bearer {api_key}"
    if content_type:
        result["Content-Type"] = content_type
    return result


def request_with_retry(url: str, data: bytes, request_headers: dict[str, str],
                       method: str = "POST", attempts: int = 4) -> bytes:
    last_error: Exception | None = None
    for attempt in range(attempts):
        req = urllib.request.Request(url, data=data, headers=request_headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=90) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            body = error.read().decode("utf-8", "replace")
            # An upload with x-upsert should be repeatable; do not retry permission/schema errors.
            if error.code not in (408, 425, 429, 500, 502, 503, 504):
                raise RuntimeError(f"HTTP {error.code}: {body[:700]}") from error
            last_error = RuntimeError(f"HTTP {error.code}: {body[:300]}")
        except (urllib.error.URLError, TimeoutError) as error:
            last_error = error
        if attempt + 1 < attempts:
            time.sleep(min(2 ** attempt, 8))
    raise RuntimeError(f"Request failed after {attempts} attempts: {last_error}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Upload AurumAscend character, weapon and material artwork to Supabase.")
    parser.add_argument("archive", help="Path to aurumascend-character-art-ready.zip")
    parser.add_argument("--bucket", default=BUCKET_DEFAULT)
    parser.add_argument("--dry-run", action="store_true", help="Validate the archive without uploading.")
    parser.add_argument("--source", choices=("skowt.cc", "skowt-items", "gachabase", "gachabase-weapons", "weapon-archive"), default="skowt.cc")
    args = parser.parse_args()

    base = (os.environ.get("SUPABASE_URL") or "").rstrip("/")
    secret = os.environ.get("SUPABASE_SECRET_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or ""
    if not base:
        parser.error("Set SUPABASE_URL in the environment.")
    if not secret and not args.dry_run:
        parser.error("Set SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY) in the environment.")
    if not os.path.isfile(args.archive):
        parser.error(f"Archive not found: {args.archive}")

    objects: list[tuple[str, bytes, str]] = []
    with zipfile.ZipFile(args.archive) as archive:
        for info in archive.infolist():
            if info.is_dir():
                continue
            source_path = PurePosixPath(info.filename).as_posix()
            if source_path in ("UPLOAD-INSTRUCTIONS.txt", "manifest.csv"):
                continue
            if PurePosixPath(source_path).parts[0].lower() in WEAPON_ARCHIVE_ROOTS:
                path = normalize_weapon_archive_path(source_path)
                if path is None:
                    continue
            else:
                path = source_path
            if not ALLOWED_PATH.fullmatch(path):
                print(f"Skip non-asset file: {source_path}")
                continue
            data = archive.read(info)
            if not data:
                raise RuntimeError(f"Empty image file: {path}")
            if path.lower().endswith(".webp") and not (data[:4] == b"RIFF" and data[8:12] == b"WEBP"):
                raise RuntimeError(f"File extension says WebP, but content is not WebP: {path}")
            if path.lower().endswith(".png") and not data.startswith(b"\x89PNG\r\n\x1a\n"):
                raise RuntimeError(f"File extension says PNG, but content is not PNG: {path}")
            if path.lower().endswith((".jpg", ".jpeg")) and not data.startswith(b"\xff\xd8\xff"):
                raise RuntimeError(f"File extension says JPEG, but content is not JPEG: {path}")
            content_type = "image/webp" if path.lower().endswith(".webp") else (
                "image/png" if path.lower().endswith(".png") else "image/jpeg"
            )
            objects.append((path, data, content_type))

    if not objects:
        raise RuntimeError("No supported images found in the ZIP archive.")

    print(f"Validated {len(objects)} image files for bucket '{args.bucket}'.")
    if args.dry_run:
        for path, data, content_type in objects[:20]:
            print(f"  {path}  {len(data):,} bytes  {content_type}")
        if len(objects) > 20:
            print(f"  ... and {len(objects) - 20} more")
        return 0

    asset_rows_by_id: dict[str, dict[str, object]] = {}
    origin = SOURCE_URLS[args.source]
    for index, (path, data, content_type) in enumerate(objects, start=1):
        encoded_path = "/".join(urllib.parse.quote(part, safe="") for part in path.split("/"))
        upload_url = f"{base}/storage/v1/object/{urllib.parse.quote(args.bucket, safe='')}/{encoded_path}"
        upload_headers = {
            **headers(secret, content_type),
            "x-upsert": "true",
            "cache-control": "public, max-age=31536000",
        }
        request_with_retry(upload_url, data, upload_headers)
        public_url = f"{base}/storage/v1/object/public/{args.bucket}/{encoded_path}"

        parts = path.split("/")
        if parts[0].lower() == "characters":
            owner_type, owner_id, file_name = "character", parts[1].lower(), parts[2]
            asset_type = file_name.rsplit(".", 1)[0].lower()
        elif parts[0].lower() == "materials":
            owner_type, owner_id, file_name = "material", parts[1].rsplit(".", 1)[0].lower(), parts[1]
            asset_type = "icon"
        elif parts[0].lower() == "weapons":
            owner_type = "weapon"
            if len(parts) == 2:
                owner_id = parts[1].rsplit(".", 1)[0].lower()
                asset_type = "artwork"
                file_name = parts[1]
            else:
                owner_id, file_name = parts[1].lower(), parts[2]
                asset_type = file_name.rsplit(".", 1)[0].lower()
        else:
            owner_type, owner_id, file_name = "element", parts[1].rsplit(".", 1)[0].lower(), parts[1]
            asset_type = "icon"

        asset_id = f"{owner_type}:{owner_id}:{asset_type}"
        asset_rows_by_id[asset_id] = {
            "id": asset_id,
            "owner_type": owner_type,
            "owner_id": owner_id,
            "asset_type": asset_type,
            "storage_path": path,
            "public_url": public_url,
            "source_url": origin,
            "mime_type": content_type,
            "file_size": len(data),
            "checksum": hashlib.sha256(data).hexdigest(),
            "source": args.source,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        print(f"[{index}/{len(objects)}] Uploaded {path}")

    # Several packs may contain alternate formats for the same asset type.
    # Upsert only the final selected path for each owner/type pair.
    asset_rows = list(asset_rows_by_id.values())
    rest_url = f"{base}/rest/v1/aa_assets?on_conflict=id"
    for start in range(0, len(asset_rows), 100):
        batch = asset_rows[start:start + 100]
        body = json.dumps(batch, ensure_ascii=False).encode("utf-8")
        rest_headers = {
            **headers(secret, "application/json"),
            "Prefer": "resolution=merge-duplicates,return=minimal",
        }
        request_with_retry(rest_url, body, rest_headers)

    print(f"Done: {len(objects)} images uploaded and {len(asset_rows)} distinct weapon assets registered.")
    print("Refresh AurumAscend after the upload.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (RuntimeError, zipfile.BadZipFile, OSError) as exc:
        print(f"Asset upload failed: {exc}", file=sys.stderr)
        raise SystemExit(1)
