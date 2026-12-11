#!/usr/bin/env python3
"""Prepare small, orientation-correct photo assets and print a gallery entry."""

import argparse
from html import escape
import os
from pathlib import Path
import re
import sys
from urllib.parse import quote

from PIL import Image, ImageOps, UnidentifiedImageError


ROOT = Path(__file__).resolve().parents[1]


def thumbnail(image, width):
    width = min(width, image.width)
    height = max(1, round(image.height * width / image.width))
    return image.resize((width, height), Image.Resampling.LANCZOS)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Original photograph (never modified)")
    parser.add_argument("--name", required=True, help="Unique lowercase slug, e.g. beach-day")
    parser.add_argument("--caption", help="Photo caption; defaults to the name")
    parser.add_argument("--output", type=Path, default=ROOT / "img" / "photos",
                        help="Asset directory (default: repository img/photos)")
    args = parser.parse_args()

    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", args.name):
        parser.error("--name must contain lowercase letters, digits, and single hyphens")
    if not args.source.is_file():
        parser.error(f"Photo not found: {args.source}")

    try:
        with Image.open(args.source) as original:
            image = ImageOps.exif_transpose(original)
            if image.mode in ("RGBA", "LA") or "transparency" in image.info:
                rgba = image.convert("RGBA")
                image = Image.new("RGB", rgba.size, "#fffdf7")
                image.paste(rgba, mask=rgba.getchannel("A"))
            else:
                image = image.convert("RGB")
            image.info.clear()
    except (OSError, UnidentifiedImageError) as error:
        parser.error(f"Unable to read photo: {error}")

    args.output.mkdir(parents=True, exist_ok=True)
    variants = []
    for width in (360, 720):
        variants.append((f"{args.name}-{width}.webp", thumbnail(image, width), 80))
    large = image.copy()
    large.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
    variants.append((f"{args.name}-large.webp", large, 86))

    # Report file sizes separately so stdout can be copied straight into index.html.
    for filename, variant, quality in variants:
        path = args.output / filename
        variant.save(path, "WEBP", quality=quality, method=6)
        print(f"{path}: {variant.width} × {variant.height}, {path.stat().st_size:,} bytes",
              file=sys.stderr)

    def asset_url(filename):
        relative = Path(os.path.relpath(args.output.resolve() / filename, ROOT)).as_posix()
        return escape(quote(relative, safe="/"), quote=True)

    unique_sizes = {}
    for filename, variant, _ in variants[:2]:
        unique_sizes.setdefault(variant.width, filename)
    srcset = ", ".join(f"{asset_url(filename)} {width}w"
                       for width, filename in unique_sizes.items())
    caption = escape(args.caption if args.caption is not None else args.name, quote=True)
    preview = variants[0][1]
    print(f'''<figure class="photo-card">
    <button class="photo-open" type="button" data-photo-open
            data-full-src="{asset_url(variants[2][0])}"
            data-caption="{caption}" aria-label="View photo: {caption}">
        <img src="{asset_url(variants[0][0])}"
             srcset="{srcset}"
             sizes="(max-width: 600px) calc(100vw - 40px), (max-width: 1100px) 42vw, 360px"
             width="{preview.width}" height="{preview.height}"
             alt="{caption}" loading="lazy" decoding="async">
        <span class="photo-open-hint" aria-hidden="true"><i class="fa fa-expand"></i> View</span>
    </button>
    <figcaption><span class="photo-number" aria-hidden="true"></span><span class="caption">{caption}</span></figcaption>
</figure>''')


if __name__ == "__main__":
    main()
