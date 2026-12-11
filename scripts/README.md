# Updating the photo album

Install the only dependency once: `python3 -m pip install Pillow`.

Put JPEG originals directly in `img/photos/`, then run:

```sh
python3 scripts/build-photo-album.py
```

The batch helper scans that directory only, leaves every original untouched, corrects camera orientation, strips metadata, and creates two WebP versions per photo under `img/photos/generated/`:

- A preview with a longest edge of 320 pixels.
- A larger view with a longest edge of 1600 pixels, loaded only when opened.

It also writes `img/photos/album.json` and refreshes the marked photo-card block in `index.html`. The browser calculates how many rows fit below the album heading and above its page controls, using the actual grid columns and thumbnail dimensions. That page size updates on window resize, and only visible thumbnails load. Each manifest entry contains an ID, original source filename, thumbnail and larger-view URLs, oriented dimensions, caption, alternative text, and display order. Edit `caption`, `alt`, and `order` there; subsequent builds preserve your edits and order for matching original filenames, while adding new photos at the end. Unchanged images are skipped; pass `--force` to regenerate them. No image is enlarged.

The card template is generated only between `<!-- PHOTO ALBUM START -->` and `<!-- PHOTO ALBUM END -->` inside `#photo-grid`. Use `--manifest-only` to skip changing the page markup.

For a local overview outside the website:

```sh
python3 scripts/build-photo-album.py --contact-sheet /tmp/photo-overview.jpg
```

The website uses only generated WebP files. `.gitignore` keeps camera originals on this computer and out of Git, so only publish the small WebP assets, manifest, and updated page markup. The original JPEGs stay in `img/photos/` locally so you can rebuild the album; keep a separate backup too.

## Preparing one photograph manually

Install the only dependency once: `python3 -m pip install Pillow`.

Run from the repository root:

```sh
python3 scripts/prepare-photo.py "/path/to/original.jpg" --name beach-day --caption "A day by the sea"
```

The helper leaves the original untouched, corrects camera orientation, removes EXIF metadata, and writes WebP files under `img/photos/`. Thumbnails are up to 360 and 720 pixels wide; the image loaded on click has a longest edge of 1600 pixels. Small originals are never enlarged. Transparency receives a pale background.

This single-photo helper is available for standalone prepared images. The paginated website album is managed by `build-photo-album.py`; add JPEG originals to `img/photos/` and use the batch workflow above so the manifest order, pagination, and page markup stay in sync.

Publish the generated WebP assets and the HTML entry. Keep large camera originals outside the repository to keep the site and future Git downloads small.
