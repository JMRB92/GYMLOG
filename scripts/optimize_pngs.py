from pathlib import Path
from PIL import Image, ImageChops
import json, os

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "optimized-png-report.json"
items = []
before_total = after_total = 0

for path in sorted(p for p in ROOT.rglob("*.png") if ".git" not in p.parts):
    original_bytes = path.stat().st_size
    temp = path.with_name(path.stem + ".optimized-tmp.png")
    with Image.open(path) as source:
        source.load()
        original = source.copy()
        dimensions = list(source.size)
        info = {}
        if source.info.get("icc_profile"):
            info["icc_profile"] = source.info["icc_profile"]
        if source.info.get("dpi"):
            info["dpi"] = source.info["dpi"]
        original.save(temp, format="PNG", optimize=True, compress_level=9, **info)
    try:
        with Image.open(temp) as candidate:
            candidate.load()
            if candidate.format != "PNG" or list(candidate.size) != dimensions:
                raise RuntimeError(f"PNG output dimensions/format changed: {path}")
            if ImageChops.difference(original.convert("RGBA"), candidate.convert("RGBA")).getbbox() is not None:
                raise RuntimeError(f"PNG pixel content changed: {path}")
        candidate_bytes = temp.stat().st_size
        if candidate_bytes < original_bytes:
            os.replace(temp, path)
            final_bytes = candidate_bytes
        else:
            temp.unlink(missing_ok=True)
            final_bytes = original_bytes
        before_total += original_bytes
        after_total += final_bytes
        items.append({
            "path": path.relative_to(ROOT).as_posix(),
            "before_bytes": original_bytes,
            "after_bytes": final_bytes,
            "saved_bytes": original_bytes - final_bytes,
            "pixel_identical": True,
            "dimensions": dimensions
        })
    finally:
        temp.unlink(missing_ok=True)

report = {
    "format": "GYM LOG lossless PNG optimization verification",
    "count": len(items),
    "before_bytes": before_total,
    "after_bytes": after_total,
    "saved_bytes": before_total - after_total,
    "saved_percent": round((1 - after_total / before_total) * 100, 2) if before_total else 0,
    "all_pixel_identical": all(x["pixel_identical"] for x in items),
    "items": items
}
REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({k: report[k] for k in ("count", "before_bytes", "after_bytes", "saved_bytes", "saved_percent", "all_pixel_identical")}, ensure_ascii=False))
