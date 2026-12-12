#!/usr/bin/env python3
"""Build the responsive WebP assets used by the home and photography pages.

Run python3 scripts/build_responsive_backgrounds.py with Pillow installed.
All four outputs are generated from the checked-in sources, never one another.
"""

from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
IMAGES = ROOT / "assets" / "images"
SCENES = IMAGES / "photography-entries"


def encode(image: Image.Image, path: Path, quality: int) -> None:
    image.save(
        path, "WEBP", quality=quality, method=6,
        icc_profile=image.info.get("icc_profile", b""),
    )
    print(f"{path.relative_to(ROOT)}: {image.width}x{image.height}, {path.stat().st_size:,} bytes")


def main() -> None:
    with Image.open(IMAGES / "homepage-bg.webp") as source:
        desktop = source.resize((1920, 1280), Image.Resampling.LANCZOS)
        encode(desktop, IMAGES / "homepage-bg-desktop.webp", 74)

        # Keep the full height and center of the source. For viewports up to
        # 4:5, object-fit:cover discards these same side regions on the client.
        half_width = source.height * 4 / 5 / 2
        center = source.width / 2
        portrait = source.resize(
            (1024, 1280), Image.Resampling.LANCZOS,
            box=(center - half_width, 0, center + half_width, source.height),
        )
        encode(portrait, IMAGES / "homepage-bg-portrait.webp", 72)

    # Intermediate sizes for high-density phones. Each of the 24 film cells
    # gets 128 source pixels across at the 3072-pixel strip resolution.
    for filename, width in (("workbench-v3.png", 1200), ("themes-strip.jpg", 3072)):
        path = SCENES / "originals" / filename
        with Image.open(path) as source:
            height = round(source.height * width / source.width)
            resized = source.resize((width, height), Image.Resampling.LANCZOS)
            encode(resized, SCENES / f"{path.stem}-{width}.webp", 82)


if __name__ == "__main__":
    main()
