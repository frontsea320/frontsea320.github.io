#!/usr/bin/env python3
"""Build a lightweight photo album from JPEG originals without changing them."""

import argparse
import hashlib
from html import escape
import json
from pathlib import Path
import re

from PIL import Image, ImageDraw, ImageFont, ImageOps


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DIRECTORY = ROOT / "img" / "photos"
SETTINGS = {"thumb_edge": 320, "thumb_quality": 74, "large_edge": 1600,
            "large_quality": 84, "version": 1}
INITIAL_VISIBLE_COUNT = 20


def natural_key(path):
    return [int(part) if part.isdigit() else part
            for part in re.split(r"(\d+)", path.name.casefold())]


def read_json(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def rgb_image(source):
    with Image.open(source) as original:
        image = ImageOps.exif_transpose(original)
        if image.mode in ("RGBA", "LA") or "transparency" in image.info:
            rgba = image.convert("RGBA")
            image = Image.new("RGB", rgba.size, "#fffdf8")
            image.paste(rgba, mask=rgba.getchannel("A"))
        else:
            image = image.convert("RGB")
        image.info.clear()
        return image


def small_image(image, edge):
    result = image.copy()
    result.thumbnail((edge, edge), Image.Resampling.LANCZOS)
    return result


def write_contact_sheet(photos, path):
    columns, tile_width, tile_height = 8, 180, 160
    rows = (len(photos) + columns - 1) // columns
    sheet = Image.new("RGB", (columns * tile_width, rows * tile_height), "#fffdf8")
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 12)
    except OSError:
        font = ImageFont.load_default()
    for index, photo in enumerate(photos):
        x, y = (index % columns) * tile_width, (index // columns) * tile_height
        with Image.open(ROOT / photo["thumbnail"]) as thumbnail:
            preview = ImageOps.contain(thumbnail, (tile_width - 12, 132))
            sheet.paste(preview, (x + (tile_width - preview.width) // 2, y + 4))
        label = f"{index + 1:02d}  {photo['id'].upper()}"
        draw.text((x + 7, y + 140), label, font=font, fill="#193f49")
    sheet.save(path, quality=88)


def render_cards(photos, initial_visible_count=INITIAL_VISIBLE_COUNT):
    cards = []
    for index, photo in enumerate(photos):
        number = index + 1
        caption = escape(str(photo.get("caption", "")), quote=True)
        alt = escape(str(photo.get("alt", "")), quote=True)
        full = escape(photo["full"], quote=True)
        thumbnail = escape(photo["thumbnail"], quote=True)
        hidden = " hidden" if index >= initial_visible_count else ""
        cards.append(f'''                        <figure class="photo-card"{hidden}>
                            <button class="photo-open" type="button" data-photo-open
                                    data-full-src="{full}"
                                    data-caption="{caption}"
                                    aria-label="View photo {number}: {caption}">
                                <img data-src="{thumbnail}"
                                     width="{photo['width']}" height="{photo['height']}"
                                     alt="{alt}" loading="lazy" decoding="async">
                                <span class="photo-open-hint" aria-hidden="true"><i class="fa fa-expand"></i></span>
                            </button>
                            <figcaption><span class="photo-number" aria-hidden="true">{number:02d}</span><span class="caption">{caption}</span></figcaption>
                        </figure>''')
    return "\n".join(cards)


def update_index(photos, initial_visible_count=INITIAL_VISIBLE_COUNT):
    index_path = ROOT / "index.html"
    source = index_path.read_text(encoding="utf-8")
    start_marker = "<!-- PHOTO ALBUM START -->"
    end_marker = "<!-- PHOTO ALBUM END -->"
    if source.count(start_marker) != 1 or source.count(end_marker) != 1:
        raise ValueError("index.html needs one PHOTO ALBUM START and END marker inside #photo-grid")
    start = source.index(start_marker) + len(start_marker)
    end = source.index(end_marker)
    if start > end:
        raise ValueError("Photo album marker order is invalid")
    source = source[:start] + "\n" + render_cards(photos, initial_visible_count) + "\n                        " + source[end:]
    source, status_count = re.subn(
        r'(<span\b[^>]*data-album-status[^>]*>).*?(</span>)',
        lambda match: f"{match.group(1)}{len(photos)} photographs{match.group(2)}",
        source, count=1, flags=re.DOTALL)
    source, label_count = re.subn(
        r'(<span\b[^>]*data-album-page-label[^>]*>).*?(</span>)',
        lambda match: f"{match.group(1)}Responsive layout{match.group(2)}",
        source, count=1, flags=re.DOTALL)
    if status_count != 1 or label_count != 1:
        raise ValueError("index.html is missing photo album status or page label")
    index_path.write_text(source, encoding="utf-8")
    return len(photos)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=DEFAULT_DIRECTORY,
                        help="Directory containing JPEG originals (default: img/photos)")
    parser.add_argument("--force", action="store_true", help="Rebuild unchanged files too")
    parser.add_argument("--contact-sheet", type=Path,
                        help="Optional local JPG overview, outside the website")
    parser.add_argument("--manifest-only", action="store_true",
                        help="Generate image assets and manifest without touching index.html")
    args = parser.parse_args()
    directory = args.directory.resolve()
    if not directory.is_dir():
        parser.error(f"Photo directory not found: {directory}")
    try:
        directory.relative_to(ROOT)
    except ValueError:
        parser.error("--directory must be within the repository")
    sources = sorted((path for path in directory.iterdir()
                      if path.is_file() and path.suffix.casefold() in (".jpg", ".jpeg")),
                     key=natural_key)
    if not sources:
        parser.error(f"No JPEG originals found directly in {directory}")

    output = directory / "generated"
    output.mkdir(exist_ok=True)
    manifest_path = directory / "album.json"
    cache_path = output / ".build-cache.json"
    prior_photos = read_json(manifest_path, {}).get("photos", [])
    existing = {photo["source"]: photo for photo in prior_photos}
    prior_positions = {
        photo["source"]: photo.get("order", position)
        for position, photo in enumerate(prior_photos)
    }
    # Keep the curator's order stable. New source files are appended in natural
    # filename order instead of reshuffling the gallery on every build.
    sources.sort(key=lambda source: (
        0 if source.name in prior_positions else 1,
        prior_positions.get(source.name, 0) if source.name in prior_positions else 0,
        natural_key(source),
    ))
    old_cache = read_json(cache_path, {})
    cache, photos, used_ids = {}, [], set()
    built = skipped = 0

    for source in sources:
        old = existing.get(source.name, {})
        identifier = old.get("id") or re.sub(r"[^a-z0-9]+", "-", source.stem.lower()).strip("-")
        identifier = identifier or "photo"
        if identifier in used_ids:
            identifier += "-" + hashlib.sha256(source.name.encode()).hexdigest()[:8]
        used_ids.add(identifier)
        thumb_path = output / f"{identifier}-thumb.webp"
        full_path = output / f"{identifier}-large.webp"
        stat = source.stat()
        signature = {"mtime_ns": stat.st_mtime_ns, "size": stat.st_size,
                     "settings": SETTINGS}
        cached = old_cache.get(source.name, {})
        if (not args.force and cached.get("signature") == signature and
                thumb_path.is_file() and full_path.is_file()):
            width, height = cached["width"], cached["height"]
            skipped += 1
        else:
            image = rgb_image(source)
            width, height = image.size
            small_image(image, SETTINGS["thumb_edge"]).save(
                thumb_path, "WEBP", quality=SETTINGS["thumb_quality"], method=6)
            small_image(image, SETTINGS["large_edge"]).save(
                full_path, "WEBP", quality=SETTINGS["large_quality"], method=6)
            built += 1
        cache[source.name] = {"signature": signature, "width": width, "height": height}
        label = re.match(r"[A-Za-z]+_?\d+", source.stem)
        label = label.group() if label else source.stem
        photos.append({
            "id": identifier,
            "source": source.name,
            "thumbnail": thumb_path.relative_to(ROOT).as_posix(),
            "full": full_path.relative_to(ROOT).as_posix(),
            "width": width,
            "height": height,
            "caption": old.get("caption", label),
            "alt": old.get("alt", label),
            "order": prior_positions.get(source.name, len(prior_positions) +
                                          sum(1 for item in photos
                                              if item["source"] not in prior_positions)),
        })

    photos.sort(key=lambda photo: photo["order"])

    manifest_path.write_text(json.dumps({"version": 1, "photos": photos},
                                        ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    cache_path.write_text(json.dumps(cache, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.contact_sheet:
        write_contact_sheet(photos, args.contact_sheet)
    if not args.manifest_only:
        photo_count = update_index(photos)
        print(f"Updated index.html ({photo_count} photos; page size adapts to the screen)")
    thumb_bytes = sum((ROOT / photo["thumbnail"]).stat().st_size for photo in photos)
    full_bytes = sum((ROOT / photo["full"]).stat().st_size for photo in photos)
    source_bytes = sum(source.stat().st_size for source in sources)
    print(f"{len(photos)} photos: {built} built, {skipped} unchanged")
    print(f"Originals: {source_bytes:,} bytes (preserved)")
    print(f"Thumbnails: {thumb_bytes:,} bytes; larger views: {full_bytes:,} bytes")
    print(f"Manifest: {manifest_path.relative_to(ROOT)}")
    if args.contact_sheet:
        print(f"Contact sheet: {args.contact_sheet}")


if __name__ == "__main__":
    main()
