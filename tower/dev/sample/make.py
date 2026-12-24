"""견본용 임시 그림과 데이터를 만든다: python3 tower/dev/sample/make.py   (Pillow 필요)
게임에는 들어가지 않는다. 검수 도구와 지도 시제품이 최종 원화가 오기 전까지 쓴다. 규격은 docs/ART-SPEC-CH1.md 와 같다."""
import json, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, "../.."); OUT = os.path.join(HERE, "ch1"); MAP = os.path.join(HERE, "map")
os.makedirs(OUT, exist_ok=True); os.makedirs(MAP, exist_ok=True); art = {}
def save(im, key, name, q=80):
    p = os.path.join(OUT, name + ".webp"); im.save(p, quality=q, method=6, lossless=im.width < 800 and im.mode == "RGBA"); art[key] = {"url": "ch1/%s.webp" % name, "w": im.width, "h": im.height}
# id: 이름, 옷, 머리, 살, 키(48칸 기준), 머리 크기, 필드 크기, 대화 그림의 크기·내림
WHO = {"ren": ("렌", "#3d7a78", "#33405c", "#f2cba6", 44, 17, 40, 1, 0), "kira": ("키라", "#b3473c", "#7a3324", "#f4d0ae", 42, 17, 40, 1, 0), "elder": ("노인", "#5b5378", "#d9dce2", "#e4bd98", 38, 16, 40, .97, 4), "girl": ("아이", "#e0a63a", "#4a3a34", "#f6d5b8", 32, 16, 40, .84, 0)}
FACES = ["default", "smile", "surprise", "sad", "angry"]
def chibi(c, pose, n):
    _, cloth, hair, skin, tall, hd, *_ = c; im = Image.new("RGBA", (48, 48)); d = ImageDraw.Draw(im); cx, foot = 24, 47
    up = {"run": [2, 0, 2, 0], "walk": [1, 0, 1, 0], "jump": [3]}.get(pose, [0])[n % (4 if pose in ("run", "walk") else 1)]; bob = 1 if pose == "idle" and n == 1 else 0; low = 9 if pose == "sit" else 0
    top = foot - tall + 1 - up + bob + low; leg = foot - 8 - up; step = {"run": [5, 0, -5, 0], "walk": [3, 0, -3, 0]}.get(pose, [0])[n % (4 if pose in ("run", "walk") else 1)]
    for s, dx in ((-1, step), (1, -step)): d.rectangle([cx + s * 3 - 2 + dx, min(leg + low, foot), cx + s * 3 + 1 + dx, foot - (up if pose == "jump" else 0)], fill="#2a2530")
    d.rounded_rectangle([cx - 7, top + hd - 2, cx + 6, leg + 1 + low], 3, fill=cloth); arm = {"cast": (8, 2, 15, 5), "cheer": (6, -9, 9, 2), "look": (6, 3, 9, 9)}.get(pose, (6, 3, 9, 10)); y = top + hd
    d.rectangle([cx + arm[0], y + arm[1], cx + arm[2], y + arm[3]], fill=skin)
    if pose == "cheer": d.rectangle([cx - 10, y - 9, cx - 7, y + 2], fill=skin)
    r = hd // 2 + 1; d.ellipse([cx - r, top, cx + r, top + hd + 1], fill=hair)
    if pose != "back":
        d.rectangle([cx - r + 4, top + 6, cx + r - 1, top + hd - 1], fill=skin); e = top + 10 - (2 if pose == "look" else 0)
        if not (pose == "idle" and n == 2): [d.rectangle([x, e, x + 1, e + (1 if pose == "sad" else 2)], fill="#20222c") for x in (cx, cx + 5)]
        if pose == "surprise": d.rectangle([cx + 3, top + hd - 3, cx + 4, top + hd - 2], fill="#803030")
    return im.resize((192, 192), Image.NEAREST)
ORDER = [("idle", 0), ("idle", 1), ("idle", 0), ("idle", 2)] + [("walk", i) for i in range(4)] + [("run", i) for i in range(4)] + [("jump", 0), ("cast", 0), ("cheer", 0), ("sad", 0), ("surprise", 0), ("look", 0), ("sit", 0), ("back", 0)]
def portrait(c, face):
    _, cloth, hair, skin, *_ = c; im = Image.new("RGBA", (720, 960)); d = ImageDraw.Draw(im)
    d.polygon([(90, 960), (150, 600), (280, 520), (470, 520), (590, 600), (650, 960)], fill=cloth); d.rectangle([320, 440, 420, 560], fill=skin); d.ellipse([150, 60, 590, 520], fill=hair); d.ellipse([210, 140, 560, 510], fill=skin); d.pieslice([170, 70, 580, 420], 180, 345, fill=hair)
    ey = 320; brow = {"angry": 26, "sad": -26, "surprise": 0}.get(face, 0)
    for x, s in ((330, 1), (480, -1)):
        if face == "smile": d.arc([x - 34, ey - 20, x + 34, ey + 34], 200, 340, fill="#20222c", width=12)
        else: h = 44 if face == "surprise" else 26 if face == "sad" else 34; d.ellipse([x - 20, ey - h, x + 20, ey + h], fill="#20222c"); d.ellipse([x - 4, ey - h + 10, x + 12, ey - h + 28], fill="#fff")
        lift = -34 if face == "surprise" else 0; d.line([(x - 40, ey - 66 + lift - brow * s), (x + 40, ey - 66 + lift + brow * s)], fill=hair, width=12)
    m = [350, 400, 460, 460]
    if face == "smile": d.chord([350, 380, 460, 470], 0, 180, fill="#a33c3c")
    elif face == "surprise": d.ellipse([385, 410, 430, 470], fill="#a33c3c")
    elif face == "sad": d.arc([350, 430, 460, 490], 190, 350, fill="#803030", width=10)
    else: d.line([(365, 440), (445, 440 if face != "angry" else 430)], fill="#803030", width=10)
    return im
A = json.load(open(os.path.join(ROOT, "data/ch1/actors.json"), encoding="utf8")); act = A["actors"]
POSES = {"idle": {"frames": [0, 1, 0, 0, 3], "fps": 3}, "walk": {"frames": [4, 5, 6, 7], "fps": 7}, "run": {"frames": [8, 9, 10, 11], "fps": 11}, "jump": {"frames": [12]}, "cast": {"frames": [13]}, "cheer": {"frames": [14, 0], "fps": 5}, "sad": {"frames": [15]}, "surprise": {"frames": [16]}, "look": {"frames": [17]}, "sit": {"frames": [18]}, "back": {"frames": [19]}}
for k, c in WHO.items():
    faces = {}
    for f in FACES: save(portrait(c, f), "smp-%s-%s" % (k, f), "stand-%s-%s" % (k, f)); faces[f] = "smp-%s-%s" % (k, f)
    st = {"faces": faces, "size": c[7], "y": c[8]}
    if k == "ren": act["ren"]["stand"] = st; continue
    sheet = Image.new("RGBA", (768, 960)); [sheet.paste(chibi(c, p, n), (i % 4 * 192, i // 4 * 192)) for i, (p, n) in enumerate(ORDER)]; save(sheet, "smp-" + k, "sheet-" + k)
    act[k] = {"name": c[0], "sheet": "smp-" + k, "cols": 4, "rows": 5, "size": c[6], "foot": [96, 1], "head": (48 - c[4]) * 4, "poses": POSES, "stand": st}
json.dump(A, open(os.path.join(HERE, "actors.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1); json.dump({"schema": 1, "items": art}, open(os.path.join(HERE, "art.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
for n in ("collection", "room"):
    d = json.load(open(os.path.join(ROOT, "data/ch1/%s.json" % n), encoding="utf8"))
    for o in d.get("loot", []) + d.get("foes", []): o.pop("scene", None)
    for o in d.get("objects", []):
        if "scene" in o.get("open", {}): o["open"] = {"journal": True}
    json.dump(d, open(os.path.join(HERE, n + ".json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
# 지도 구간 그림 10장: 1000×2400, 아래에서 위로 이어진다
SKY = [("#f7c98b", "#d98f5c"), ("#d98f5c", "#3f8d9b"), ("#3f8d9b", "#3c7a57"), ("#3c7a57", "#6f7f8f"), ("#6f7f8f", "#3b3a62"), ("#3b3a62", "#4f93b8"), ("#4f93b8", "#c3d8e6"), ("#c3d8e6", "#7fa6cf"), ("#7fa6cf", "#24305e"), ("#24305e", "#0c1130")]
mix = lambda a, b, t: tuple(round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t) for i in (1, 3, 5))
for i, (lo, hi) in enumerate(SKY):
    im = Image.new("RGB", (125, 300)); d = ImageDraw.Draw(im)
    for y in range(300): d.line([(0, y), (125, y)], fill=mix(hi, lo, y // 12 * 12 / 299))
    wide = 50 - i * 2; nxt = 50 - (i + 1) * 2
    for y in range(300): w = nxt + (wide - nxt) * y / 299; col = "#8d8797" if (y // 30 + i) % 2 else "#968fa0"; d.line([(62 - w, y), (62 + w, y)], fill=col); d.point([(62 - w, y), (62 + w, y)], fill="#4a4658")
    for y in range(14, 300, 30):
        d.line([(62 - wide + 2, y + 15), (62 + wide - 2, y + 15)], fill="#77718a")
        for x in range(22, 110, 20): d.rectangle([x, y, x + 5, y + 8], fill="#5b566c"); d.rectangle([x + 1, y + 1, x + 4, y + 7], fill="#e8c878" if (x + y + i) % 3 == 0 else "#3f3c50")
    im.resize((1000, 2400), Image.NEAREST).save(os.path.join(MAP, "sec-%02d.webp" % (i + 1)), quality=60, method=6)
print("견본", len(art), "장, 지도 10장")
