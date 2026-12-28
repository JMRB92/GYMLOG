from pathlib import Path
from PIL import Image, ImageOps, ImageChops, ImageStat
import json

ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "assets" / "stretching"
REPORT = ROOT / "optimized-image-report.json"

def rms_difference(a, b):
    diff = ImageChops.difference(a.convert("RGB"), b.convert("RGB"))
    return round(sum(ImageStat.Stat(diff).rms) / 3, 3)

if not ASSET_DIR.is_dir():
    raise SystemExit(f"Missing asset directory: {ASSET_DIR}")

items = []
source_total = 0
webp_total = 0
sources = sorted(ASSET_DIR.glob("*.jpg"))
if not sources:
    existing = sorted(ASSET_DIR.glob("*.webp"))
    if len(existing) != 40:
        raise RuntimeError(f"Expected 40 source JPGs or 40 optimized WebPs; found {len(sources)} JPG and {len(existing)} WebP")
    for image_path in existing:
        with Image.open(image_path) as image:
            if image.format != "WEBP" or image.width < 1 or image.height < 1:
                raise RuntimeError(f"Invalid optimized image: {image_path.name}")
    print(json.dumps({"stretching_count": 40, "existing_webp_validated": True}, ensure_ascii=False))
    raise SystemExit(0)
for source in sources:
    with Image.open(source) as opened:
        original = ImageOps.exif_transpose(opened).convert("RGB")
        dimensions = list(original.size)
        output = source.with_suffix(".webp")
        original.save(output, "WEBP", quality=82, method=6)
    with Image.open(output) as converted:
        if converted.format != "WEBP" or list(converted.size) != dimensions:
            raise RuntimeError(f"Invalid WebP output or dimensions changed: {output.name}")
        decoded = converted.convert("RGB")
    rms = rms_difference(original, decoded)
    if rms > 12:
        raise RuntimeError(f"Visual difference too high for {source.name}: RMS {rms}")
    source_bytes, webp_bytes = source.stat().st_size, output.stat().st_size
    source_total += source_bytes
    webp_total += webp_bytes
    items.append({
        "source": source.relative_to(ROOT).as_posix(),
        "webp": output.relative_to(ROOT).as_posix(),
        "source_bytes": source_bytes,
        "webp_bytes": webp_bytes,
        "saving_bytes": source_bytes - webp_bytes,
        "saving_percent": round((1 - webp_bytes / source_bytes) * 100, 2),
        "dimensions": dimensions,
        "rgb_rms_difference": rms,
        "verified": True
    })

if len(items) != 40:
    raise RuntimeError(f"Expected 40 original JPG files, found {len(items)}")

logo_source = ROOT / "gym-log-logo.png"
logo_output = ROOT / "gym-log-logo.webp"
logo_info = {"source": logo_source.name, "webp": logo_output.name, "verified": False}
if logo_source.exists():
    with Image.open(logo_source) as opened:
        original = ImageOps.exif_transpose(opened).convert("RGBA")
        dimensions = list(original.size)
        original.save(logo_output, "WEBP", lossless=True, method=6)
    with Image.open(logo_output) as converted:
        decoded = converted.convert("RGBA")
        if converted.format != "WEBP" or list(decoded.size) != dimensions:
            raise RuntimeError("Logo WebP format or dimensions invalid")
    if ImageChops.difference(original, decoded).getbbox() is not None:
        raise RuntimeError("Lossless logo conversion is not pixel-identical")
    logo_info.update({
        "source_bytes": logo_source.stat().st_size,
        "webp_bytes": logo_output.stat().st_size,
        "saving_bytes": logo_source.stat().st_size - logo_output.stat().st_size,
        "dimensions": dimensions,
        "pixel_identical": True,
        "verified": True
    })

report = {
    "format": "GYM LOG image optimization verification",
    "conversion": "Pillow WebP; JPEG quality 82, method 6; logo lossless",
    "stretching_images": items,
    "stretching_count": len(items),
    "stretching_source_bytes": source_total,
    "stretching_webp_bytes": webp_total,
    "stretching_saving_bytes": source_total - webp_total,
    "stretching_saving_percent": round((1 - webp_total / source_total) * 100, 2),
    "logo": logo_info,
    "originals_preserved": True,
    "qr_and_pwa_icons_untouched": True
}
REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({
    "stretching_count": len(items),
    "source_bytes": source_total,
    "webp_bytes": webp_total,
    "saving_bytes": source_total - webp_total,
    "saving_percent": report["stretching_saving_percent"],
    "logo": logo_info
}, ensure_ascii=False))
