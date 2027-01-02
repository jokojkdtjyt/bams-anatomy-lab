"""Second step: names, and the outline of every part.

  python3 tools/pictures/labels.py <out folder> [--only=name,name]

Reads <out>/raw and writes:
  <out>/<name>.webp       with the names written on it (works everywhere)
  <out>/3d/<name>.webp    the picture alone, transparent, for the app
  <out>/3d/<name>.json    size, and for each part: name, point, outline. The app uses it to light a part up
"""
import json, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

INTER = "/usr/share/fonts/opentype/inter/Inter-%s.otf"
PAPER, INK, LINE = (241, 245, 242), (20, 36, 29), (120, 142, 133)


def key(i):
    i += 1
    return [round((i % 5) / 4 * 255), round((i // 5 % 5) / 4 * 255), round((i // 25 % 5) / 4 * 255)]


def one(out, name):
    pic = Image.open(f"{out}/raw/{name}.png").convert("RGBA"); W, H = pic.size
    flat = np.array(Image.open(f"{out}/raw/{name}.id.png").convert("RGBA").resize((W, H), 0)).astype(int)
    if os.path.exists(f"{out}/raw/{name}.id2.png"):
        under = np.array(Image.open(f"{out}/raw/{name}.id2.png").convert("RGBA").resize((W, H), 0)).astype(int); empty = flat[..., 3] < 128; flat[empty] = under[empty]
    meta = json.load(open(f"{out}/raw/{name}.json")); k = W / 1200
    parts, hidden, every = [], [], np.zeros((H, W), np.uint8)
    for i, part in enumerate(meta["parts"]):
        mask = ((np.abs(flat[..., :3] - key(i)).max(-1) < 24) & (flat[..., 3] > 127)).astype(np.uint8)
        if mask.sum() < 90 * k * k: hidden.append(part["label"]); continue
        every |= mask
        # The point of the name: the thickest place of the biggest piece.
        n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(mask, np.ones((3, 3))))
        big = 1 + int(np.argmax(st[1:, 4])); far = cv2.distanceTransform(((lab == big) & (mask > 0)).astype(np.uint8), cv2.DIST_L2, 5)
        y, x = np.unravel_index(int(far.argmax()), far.shape)
        lines, _ = cv2.findContours(cv2.dilate(mask, np.ones((3, 3))), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        path = ""
        for c in lines:
            if cv2.contourArea(c) < 14 * k * k: continue
            c = cv2.approxPolyDP(c, 1.1 * k, True)[:, 0]
            if len(c) > 2: path += "M" + "L".join(f"{int(a)} {int(b)}" for a, b in c) + "Z"
        parts.append({**part, "x": int(x), "y": int(y), "d": path, "size": int(mask.sum())})
    ys, xs = np.where((every > 0) | (flat[..., 3] > 127))
    pad = round(64 * k); x0, x1, y0, y1 = max(0, xs.min() - pad), min(W, xs.max() + pad), max(0, ys.min() - pad), min(H, ys.max() + pad)
    low = round(620 * k)
    if x1 - x0 < low: m = (x0 + x1) // 2; x0, x1 = max(0, m - low // 2), min(W, m + low // 2)
    low = round(430 * k)
    if y1 - y0 < low: m = (y0 + y1) // 2; y0, y1 = max(0, m - low // 2), min(H, m + low // 2)
    # No hard edge: what lies around the subject melts away.
    a = np.array(pic).astype(np.float32)[y0:y1, x0:x1]; h, w = a.shape[:2]
    gx = np.minimum(np.arange(w), np.arange(w)[::-1]); gy = np.minimum(np.arange(h), np.arange(h)[::-1])
    soft = np.clip(np.minimum(gx[None, :], gy[:, None]) / (60 * k), 0, 1); soft = soft * soft * (3 - 2 * soft)
    solid = cv2.GaussianBlur(every[y0:y1, x0:x1].astype(np.float32), (0, 0), 1.2)
    rim = np.clip(np.minimum(gx[None, :], gy[:, None]) / (26 * k), 0, 1)
    a[..., 3] *= np.maximum(soft, np.clip(solid * 1.5, 0, 1) * rim); pic = Image.fromarray(a.astype(np.uint8))
    for p in parts:
        p["x"] -= int(x0); p["y"] -= int(y0)
        p["d"] = "M".join("L".join(f"{int(q.split()[0]) - x0} {int(q.split()[1]) - y0}" for q in seg.rstrip("Z").split("L")) + "Z" if seg else "" for seg in p["d"].split("M"))
    # Two columns of names, each in the order of its points, so that no line crosses another.
    parts.sort(key=lambda p: p["x"]); half = len(parts) // 2; mid = w / 2
    left = [p for p in parts if p["x"] < mid]; right = [p for p in parts if p["x"] >= mid]
    while len(left) - len(right) > 1: right.insert(0, left.pop())
    while len(right) - len(left) > 1: left.append(right.pop(0))
    os.makedirs(f"{out}/3d", exist_ok=True)
    for p in left: p["s"] = "l"
    for p in right: p["s"] = "r"
    pic.save(f"{out}/3d/{name}.webp", quality=84, method=6)
    json.dump({"w": w, "h": h, "parts": [{"id": p["id"], "n": p["label"], "x": p["x"], "y": p["y"], "s": p["s"], "d": p["d"]} for p in parts]}, open(f"{out}/3d/{name}.json", "w"), separators=(",", ":"), ensure_ascii=False)
    # The labelled copy.
    z = 1200 / W; big = pic.resize((round(w * z), round(h * z)), Image.LANCZOS); w2, h2 = big.size
    font = ImageFont.truetype(INTER % "SemiBold", 27); side = 320
    def rows(text):
        words, lines = text.split(), [""]
        for word in words:
            t = (lines[-1] + " " + word).strip()
            if font.getlength(t) > side - 50 and lines[-1]: lines.append(word)
            else: lines[-1] = t
        return lines
    cols = {}
    for s, col in (("l", left), ("r", right)):
        col.sort(key=lambda p: p["y"]); tall = [len(rows(p["label"])) * 32 + 16 for p in col]
        at = [p["y"] * z for p in col]
        for _ in range(200):
            for i in range(len(col) - 1):
                need = (tall[i] + tall[i + 1]) / 2 - (at[i + 1] - at[i])
                if need > 0: at[i] -= need / 2; at[i + 1] += need / 2
        cols[s] = (col, tall, at)
    top = min([0] + [y - t / 2 for c, tl, yl in cols.values() for y, t in zip(yl, tl)]); end = max([h2] + [y + t / 2 for c, tl, yl in cols.values() for y, t in zip(yl, tl)])
    oy = round(18 - top); card = Image.new("RGB", (w2 + 2 * side, round(end - top) + 36), PAPER); card.paste(big, (side, oy), big)
    S = 3; ink = Image.new("RGBA", (card.width * S, card.height * S), (0, 0, 0, 0)); d = ImageDraw.Draw(ink); big3 = ImageFont.truetype(INTER % "SemiBold", 27 * S)
    for s, (col, tall, at) in cols.items():
        for p, y in zip(col, at):
            lines = rows(p["label"]); wide = max(font.getlength(t) for t in lines)
            px, py, yy = side + p["x"] * z, oy + p["y"] * z, oy + y
            edge = side - 22 if s == "l" else side + w2 + 22
            bend = edge + (26 if s == "l" else -26)
            d.line([(edge * S, yy * S), (bend * S, yy * S), (px * S, py * S)], fill=(*LINE, 255), width=5, joint="curve")
            d.ellipse([(px - 6) * S, (py - 6) * S, (px + 6) * S, (py + 6) * S], fill=(255, 255, 255, 255), outline=(*INK, 255), width=6)
            for i, t in enumerate(lines):
                ty = yy + (i - (len(lines) - 1) / 2) * 32
                d.text(((edge - 12 if s == "l" else edge + 12) * S, ty * S), t, font=big3, fill=(*INK, 255), anchor="rm" if s == "l" else "lm")
    ink = ink.resize(card.size, Image.LANCZOS); card.paste(ink, (0, 0), ink); card.save(f"{out}/{name}.webp", quality=86, method=6)
    print(name, f"{len(parts)} names", "HIDDEN: " + ", ".join(hidden) if hidden else "")


if __name__ == "__main__":
    out = sys.argv[1]; only = next((a.split("=")[1].split(",") for a in sys.argv if a.startswith("--only=")), None)
    for f in sorted(os.listdir(out + "/raw")):
        if f.endswith(".json") and (not only or f[:-5] in only): one(out, f[:-5])
