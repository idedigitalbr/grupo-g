#!/usr/bin/env python3
"""
Gera as imagens dos 19 perfis de profissionais em public/assets/img/profissionais/<slug>/:
  avatar.webp (480x480, monograma ilustrado), capa.webp (1800x640) e projeto-N.webp (960x660).

As fotos dos projetos são recortes (com espelhamento e ajuste leve de tom) das fotos já existentes em
public/assets/img/stitch/. Nenhuma foto é de pessoa real e nenhuma imagem é de terceiros. Tudo é conteúdo
demonstrativo, a trocar pelas fotos reais de cada profissional (veja CREDITOS-profissionais.md).

Uso: python3 scripts/gerar-imagens-profissionais.py   (idempotente: gera sempre os mesmos arquivos)
"""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/assets/img/stitch"
OUT = ROOT / "public/assets/img/profissionais"
CONTENT = json.loads((ROOT / "server/seed-data/professionals-content.json").read_text(encoding="utf-8"))

# tema da foto -> fotos de origem (stitch/photo-NN.webp), sem pessoas
POOL = {
    "fachada": ["00", "03", "06"],
    "fachada2": ["03", "06", "00"],
    "externa": ["00", "06", "03"],
    "sala": ["04", "15", "19"],
    "jantar": ["04", "15"],
    "quarto": ["15", "04"],
    "cozinha": ["07"],
    "cozinha2": ["07", "19"],
    "banheiro": ["08"],
    "escritorio": ["09", "19"],
    "comercial": ["19", "09"],
    "detalhe": ["18", "02", "14"],
    "pedra": ["14", "18"],
}
# retângulos de recorte (fração da imagem: x0, y0, x1, y1); todos com proporção parecida com 960x660
CROPS = [
    (0.00, 0.00, 1.00, 1.00), (0.00, 0.00, 0.72, 0.84), (0.28, 0.00, 1.00, 0.84), (0.14, 0.08, 0.86, 0.92),
    (0.00, 0.16, 0.72, 1.00), (0.28, 0.16, 1.00, 1.00), (0.20, 0.12, 0.74, 0.76), (0.06, 0.06, 0.62, 0.70),
    (0.38, 0.06, 0.94, 0.70), (0.10, 0.30, 0.66, 0.94), (0.34, 0.30, 0.90, 0.94),
]
W, H = 960, 660
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"


def seed(*parts) -> int:
    return int(hashlib.sha256("|".join(map(str, parts)).encode()).hexdigest()[:8], 16)


def load(num: str) -> Image.Image:
    return Image.open(SRC / f"photo-{num}.webp").convert("RGB")


def crop_to(im: Image.Image, box, size, flip: bool, tone) -> Image.Image:
    w, h = im.size
    x0, y0, x1, y1 = (int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h))
    part = im.crop((x0, y0, x1, y1))
    # ajusta a proporção do recorte para a do destino sem esticar
    tw, th = size
    ratio = tw / th
    cw, ch = part.size
    if cw / ch > ratio:
        nw = int(ch * ratio)
        part = part.crop(((cw - nw) // 2, 0, (cw - nw) // 2 + nw, ch))
    else:
        nh = int(cw / ratio)
        part = part.crop((0, (ch - nh) // 2, cw, (ch - nh) // 2 + nh))
    part = part.resize(size, Image.LANCZOS)
    if flip:
        part = part.transpose(Image.FLIP_LEFT_RIGHT)
    part = ImageEnhance.Brightness(part).enhance(tone[0])
    part = ImageEnhance.Color(part).enhance(tone[1])
    return ImageEnhance.Contrast(part).enhance(tone[2])


def tone_for(slug: str, n: int):
    s = seed("tom", slug, n)
    return (0.96 + (s % 9) / 100, 0.92 + ((s >> 4) % 17) / 100, 0.98 + ((s >> 8) % 7) / 100)


PALETTES = [  # fundos do avatar: (topo, base), tons do Premium Gold
    ("#3a2e1c", "#a07a2c"), ("#2b2418", "#c9a24a"), ("#40331f", "#b8903d"), ("#26211a", "#8f6b22"),
    ("#4a3a22", "#d4b062"), ("#2f281b", "#a98334"), ("#382c1a", "#bf9640"), ("#241f17", "#9c7a30"),
]


def avatar(slug: str, name: str, idx: int) -> Image.Image:
    size = 480 * 3
    top, base = PALETTES[idx % len(PALETTES)]
    im = Image.new("RGB", (size, size), top)
    px = ImageDraw.Draw(im)
    for y in range(size):  # degradê vertical
        t = y / size
        c1, c2 = tuple(int(top[i:i + 2], 16) for i in (1, 3, 5)), tuple(int(base[i:i + 2], 16) for i in (1, 3, 5))
        px.line([(0, y), (size, y)], fill=tuple(int(c1[k] + (c2[k] - c1[k]) * t) for k in range(3)))
    d = ImageDraw.Draw(im, "RGBA")
    d.ellipse((size * 0.08, size * 0.08, size * 0.92, size * 0.92), outline=(247, 231, 204, 150), width=int(size * 0.008))
    d.ellipse((size * 0.12, size * 0.12, size * 0.88, size * 0.88), outline=(247, 231, 204, 70), width=int(size * 0.004))
    words = [w for w in name.split() if w[0].isalpha()]
    initials = (words[0][0] + words[-1][0]).upper() if len(words) > 1 else name[:2].upper()
    font = ImageFont.truetype(SERIF, int(size * 0.30))
    box = d.textbbox((0, 0), initials, font=font)
    d.text(((size - (box[2] - box[0])) / 2 - box[0], (size - (box[3] - box[1])) / 2 - box[1] - size * 0.01), initials, font=font, fill=(247, 231, 204, 255))
    return im.resize((480, 480), Image.LANCZOS)


def build():
    slugs = list(CONTENT)
    names = {p["id"]: p["name"] for p in json.loads((ROOT / "server/seed-data/professionals.json").read_text(encoding="utf-8"))}
    total = 0
    for idx, slug in enumerate(slugs):
        folder = OUT / slug
        folder.mkdir(parents=True, exist_ok=True)
        avatar(slug, names[slug], idx).save(folder / "avatar.webp", "WEBP", quality=88, method=6)
        used = set()
        first_photo = "05" if not CONTENT[slug]["projects"] else None  # Marina já tem o portfólio de exemplo (PF-01 a PF-20)
        for n, project in enumerate(CONTENT[slug]["projects"], start=1):
            pool = POOL[project["shot"]]
            s = seed("proj", slug, n, project["shot"])
            # tenta combinações (foto, recorte, espelho) ainda não usadas neste perfil
            for attempt in range(60):
                photo = pool[(s + attempt) % len(pool)]
                box_i = (s // 7 + attempt * 3) % len(CROPS)
                flip = ((s >> 5) + attempt) % 2 == 1
                key = (photo, box_i, flip)
                if key not in used:
                    break
            used.add(key)
            if first_photo is None:
                first_photo = photo
            crop_to(load(photo), CROPS[box_i], (W, H), flip, tone_for(slug, n)).save(folder / f"projeto-{n}.webp", "WEBP", quality=76, method=6)
            total += 1
        # capa: faixa larga da foto do primeiro projeto (outro recorte), escurecida pela própria página
        cover_photo = load(first_photo)
        wband = (0.0, 0.18 + (seed("capa", slug) % 30) / 100, 1.0, 0.18 + (seed("capa", slug) % 30) / 100 + 0.42)
        crop_to(cover_photo, wband, (1800, 640), seed("capaflip", slug) % 2 == 1, tone_for(slug, 0)).save(folder / "capa.webp", "WEBP", quality=74, method=6)
        total += 2
    print(f"{total} imagens em {OUT}")


if __name__ == "__main__":
    build()
