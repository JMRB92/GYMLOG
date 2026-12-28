from pathlib import Path
from PIL import Image, ImageOps, ImageChops, ImageStat
import json

ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "assets" / "stretching"
REPORT = ROOT / "optimized-image-report.json"

def rms_difference(a, b):
    diff = ImageChops.difference(a.convert("RGB"), b.convert("RGB"))
    return round(sum(ImageStat.Stat(diff).rms) / 3, 3)

def lossless_webp(source, output, label):
    with Image.open(source) as opened:
        original = ImageOps.exif_transpose(opened).convert("RGBA")
        dimensions = list(original.size)
        original.save(output, "WEBP", lossless=True, method=6)
    with Image.open(output) as converted:
        decoded = converted.convert("RGBA")
        if converted.format != "WEBP" or list(decoded.size) != dimensions:
            raise RuntimeError(f"{label} WebP format or dimensions invalid")
    if ImageChops.difference(original, decoded).getbbox() is not None:
        raise RuntimeError(f"{label} lossless conversion is not pixel-identical")
    source_bytes, webp_bytes = source.stat().st_size, output.stat().st_size
    if webp_bytes >= source_bytes:
        output.unlink(missing_ok=True)
        return {"source":source.name,"webp":output.name,"source_bytes":source_bytes,"webp_bytes":source_bytes,"saving_bytes":0,"dimensions":dimensions,"pixel_identical":True,"used_webp":False}
    return {"source":source.name,"webp":output.name,"source_bytes":source_bytes,"webp_bytes":webp_bytes,"saving_bytes":source_bytes-webp_bytes,"dimensions":dimensions,"pixel_identical":True,"used_webp":True}

if not ASSET_DIR.is_dir():
    raise SystemExit(f"Missing asset directory: {ASSET_DIR}")

previous = json.loads(REPORT.read_text(encoding="utf-8")) if REPORT.exists() else {}
items = previous.get("stretching_images", [])
source_total = previous.get("stretching_source_bytes", 0)
webp_total = previous.get("stretching_webp_bytes", 0)
sources = sorted(ASSET_DIR.glob("*.jpg"))
if sources:
    items=[];source_total=0;webp_total=0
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
        source_total += source_bytes;webp_total += webp_bytes
        items.append({
            "source": source.relative_to(ROOT).as_posix(),
            "webp": output.relative_to(ROOT).as_posix(),
            "source_bytes": source_bytes,"webp_bytes": webp_bytes,
            "saving_bytes": source_bytes-webp_bytes,
            "saving_percent": round((1-webp_bytes/source_bytes)*100,2),
            "dimensions": dimensions,"rgb_rms_difference": rms,"verified": True
        })
    if len(items) != 40:
        raise RuntimeError(f"Expected 40 original JPG files, found {len(items)}")
else:
    existing=sorted(ASSET_DIR.glob("*.webp"))
    if len(existing)!=40:
        raise RuntimeError(f"Expected 40 source JPGs or 40 optimized WebPs; found {len(sources)} JPG and {len(existing)} WebP")
    for image_path in existing:
        with Image.open(image_path) as image:
            if image.format!="WEBP" or image.width<1 or image.height<1:
                raise RuntimeError(f"Invalid optimized image: {image_path.name}")

logo_source=ROOT/"gym-log-logo.png"
logo_output=ROOT/"gym-log-logo.webp"
logo_info=previous.get("logo",{"source":logo_source.name,"webp":logo_output.name,"verified":False})
if logo_source.exists():
    logo_info=lossless_webp(logo_source,logo_output,"Logo")
    logo_info["verified"]=True
elif logo_output.exists():
    with Image.open(logo_output) as image:
        if image.format!="WEBP" or image.width<1 or image.height<1:
            raise RuntimeError("Existing logo WebP is invalid")

qr_source=ROOT/"assets-gymlog247-qr.png"
qr_output=ROOT/"assets-gymlog247-qr.webp"
qr_info=previous.get("qr",{"source":qr_source.name,"webp":qr_output.name,"verified":False})
if qr_source.exists():
    qr_info=lossless_webp(qr_source,qr_output,"QR")
    qr_info["verified"]=True
elif qr_output.exists():
    with Image.open(qr_output) as image:
        if image.format!="WEBP" or image.width<1 or image.height<1:
            raise RuntimeError("Existing QR WebP is invalid")

report={
    "format":"GYM LOG image optimization verification",
    "conversion":"Pillow WebP; stretching JPEG quality 82; logo and QR lossless pixel-identical",
    "stretching_images":items,"stretching_count":len(items),
    "stretching_source_bytes":source_total,"stretching_webp_bytes":webp_total,
    "stretching_saving_bytes":source_total-webp_total,
    "stretching_saving_percent":round((1-webp_total/source_total)*100,2) if source_total else previous.get("stretching_saving_percent",0),
    "logo":logo_info,"qr":qr_info,
    "originals_preserved":previous.get("originals_preserved",True),
    "originals_removed_after_validation":previous.get("originals_removed_after_validation",False),
    "pwa_icons_untouched":True
}
REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps({
    "stretching_count":len(items),"stretching_saving_bytes":report["stretching_saving_bytes"],
    "logo":logo_info,"qr":qr_info
},ensure_ascii=False))
