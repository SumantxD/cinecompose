"""Fetch CC0 Poly Haven models / textures into cine-compose, optimized and recorded.

  python fetch_polyhaven.py model boombox school radio    -> public/models/school/boombox.glb, provenance keyed "radio" (= the SCENE_MODELS id; check-forest requires it)
  python fetch_polyhaven.py texture brick_wall_02         -> public/textures/brick_wall_02/{color,normal,roughness}.webp (+ provenance)

Prints the manifest line to paste into src/assets/manifest.ts (SCENE_MODELS / SURFACES).
Models: 1K glTF -> @gltf-transform/cli optimize (meshopt, WebP <=1K). Textures: 1K JPG -> WebP (normal maps stay linear).
"""
import hashlib, json, os, subprocess, sys, tempfile, urllib.request

CC = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
API = "https://api.polyhaven.com"


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "cine-compose-asset-fetch"}), timeout=60) as r:
        return r.read()


def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def credit(path_md, what):
    """Append a CREDITS.md row (license recorded before the asset is committed)."""
    import datetime
    p = os.path.join(CC, "public", "CREDITS.md")
    row = f"| `{path_md}` | {what} | CC0 1.0 | https://polyhaven.com/a/{path_md.split('/')[-2] if path_md.endswith('/') else ''} | {datetime.date.today()} |\n"
    if f"`{path_md}`" not in open(p).read(): open(p, "a").write(row)


def info(asset):
    return json.loads(get(f"{API}/info/{asset}"))


def model(asset, folder, mid=None):
    mid = mid or asset.lower()
    files = json.loads(get(f"{API}/files/{asset}"))["gltf"]["1k"]["gltf"]
    tmp = tempfile.mkdtemp()
    gltf = os.path.join(tmp, os.path.basename(files["url"]))
    open(gltf, "wb").write(get(files["url"]))
    for rel, f in files.get("include", {}).items():
        dst = os.path.join(tmp, rel); os.makedirs(os.path.dirname(dst), exist_ok=True); open(dst, "wb").write(get(f["url"]))
    out_rel = f"models/{folder}/{asset.lower()}.glb"; out = os.path.join(CC, "public", out_rel)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(["npx", "-y", "@gltf-transform/cli@4.5.1", "optimize", gltf, out, "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", "1024"], check=True, capture_output=True)
    meta = info(asset)
    prov_path = os.path.join(CC, "public", "models", folder, "provenance.json")
    prov = json.load(open(prov_path)) if os.path.exists(prov_path) else {"version": 1, "models": {}}
    prov["models"][mid] = {"file": out_rel, "source": f"https://polyhaven.com/a/{asset}", "author": ", ".join(meta.get("authors", {})),
                                     "license": "CC0 1.0", "licenseText": "https://polyhaven.com/license", "sourceDownload": files["url"],
                                     "optimizer": "@gltf-transform/cli 4.5.1; EXT_meshopt_compression; textures ≤1K WebP", "bytes": os.path.getsize(out), "sha256": sha(out)}
    json.dump(prov, open(prov_path, "w"), indent=1)
    open(os.path.join(CC, "public", "CREDITS.md"), "a").write(f"| `{out_rel}` | Poly Haven — {meta['name']}, {', '.join(meta.get('authors', {}))}; optimized GLB, \u22641K WebP maps. | CC0 1.0 | https://polyhaven.com/a/{asset} | {__import__('datetime').date.today()} |\n")
    print(f"  {mid}: {{ file: '/{out_rel}', source: 'https://polyhaven.com/a/{asset}', license: 'CC0-1.0' }},   # {os.path.getsize(out) // 1024} KB, dims {meta.get('dimensions')}")


def texture(asset):
    files = json.loads(get(f"{API}/files/{asset}"))
    pick = {"color": files["Diffuse"]["1k"]["jpg"], "normal": files["nor_gl"]["1k"]["jpg"], "roughness": files["Rough"]["1k"]["jpg"]}
    folder = os.path.join(CC, "public", "textures", asset); os.makedirs(folder, exist_ok=True)
    maps, src = [], {}
    from PIL import Image
    linear = [0.0, 0.0, 0.0]
    for ch, f in pick.items():
        jpg = os.path.join(tempfile.mkdtemp(), f"{ch}.jpg"); open(jpg, "wb").write(get(f["url"]))
        src[ch] = {"md5": f.get("md5")}
        webp = os.path.join(folder, f"{ch}.webp")
        subprocess.run(["cwebp", "-quiet", "-q", "92" if ch != "normal" else "100", jpg, "-o", webp], check=True)
        maps.append({"channel": ch, "path": f"textures/{asset}/{ch}.webp", "bytes": os.path.getsize(webp), "sha256": sha(webp)})
        if ch == "color":
            px = Image.open(jpg).convert("RGB").resize((64, 64)).getdata()
            lin = lambda c: (c / 255) / 12.92 if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4
            linear = [round(sum(lin(p[i]) for p in px) / len(px), 7) for i in range(3)]
    prov_path = os.path.join(CC, "public", "textures", "provenance.json"); prov = json.load(open(prov_path))
    prov["assets"] = [a for a in prov["assets"] if a["id"] != asset] + [{"id": asset, "source": "Poly Haven", "url": f"https://polyhaven.com/a/{asset}", "licence": "CC0 1.0 Universal",
                                                                         "licenceUrl": "https://creativecommons.org/publicdomain/zero/1.0/", "sourceFiles": src, "maps": maps}]
    json.dump(prov, open(prov_path, "w"), indent=1)
    credit(f"textures/{asset}/", f"Poly Haven — {info(asset)['name']}, 1K source maps; WebP conversions")
    print(f"  <kind>: {{ id: '{asset}', source: 'Poly Haven — {info(asset)['name']}', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: {linear}, sourceUrl: 'https://polyhaven.com/a/{asset}', maps: {{ color: 'color', normal: 'normal', roughness: 'roughness' }} }},")


if __name__ == "__main__":
    kind, asset = sys.argv[1], sys.argv[2]
    model(asset, sys.argv[3] if len(sys.argv) > 3 else "school", sys.argv[4] if len(sys.argv) > 4 else None) if kind == "model" else texture(asset)
