from pathlib import Path
from PIL import Image
from collections import defaultdict
import json, statistics

ROOT=Path(__file__).resolve().parents[1]
REPORT=ROOT/"image-dimension-audit.json"
extensions={".webp",".png",".jpg",".jpeg"}
groups=defaultdict(list)
all_items=[]
for path in sorted(p for p in ROOT.rglob("*") if p.is_file() and p.suffix.lower() in extensions and ".git" not in p.parts):
    try:
        with Image.open(path) as image:
            item={
                "path":path.relative_to(ROOT).as_posix(),
                "bytes":path.stat().st_size,
                "width":image.width,
                "height":image.height,
                "mode":image.mode,
                "format":image.format
            }
    except Exception as exc:
        item={"path":path.relative_to(ROOT).as_posix(),"bytes":path.stat().st_size,"error":str(exc)}
    all_items.append(item)
    parts=item["path"].split("/")
    group="/".join(parts[:2]) if len(parts)>1 else "root"
    groups[group].append(item)

summaries=[]
for name,items in sorted(groups.items(),key=lambda x:sum(i["bytes"] for i in x[1]),reverse=True):
    valid=[i for i in items if "width" in i]
    sizes=[i["bytes"] for i in valid]
    maxdim=[max(i["width"],i["height"]) for i in valid]
    summaries.append({
        "group":name,"count":len(items),
        "total_bytes":sum(i["bytes"] for i in items),
        "median_bytes":round(statistics.median(sizes)) if sizes else 0,
        "max_bytes":max(sizes) if sizes else 0,
        "max_dimension":max(maxdim) if maxdim else 0,
        "over_1280px":sum(1 for d in maxdim if d>1280),
        "over_250kb":sum(1 for i in valid if i["bytes"]>250*1024)
    })
top=sorted((i for i in all_items if "width" in i),key=lambda i:i["bytes"],reverse=True)[:30]
report={
    "count":len(all_items),
    "total_bytes":sum(i["bytes"] for i in all_items),
    "total_megabytes":round(sum(i["bytes"] for i in all_items)/1048576,2),
    "groups":summaries,
    "largest_30":top
}
REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps({"count":report["count"],"total_megabytes":report["total_megabytes"],"groups":summaries,"largest_30":top[:15]},ensure_ascii=False,indent=2))
