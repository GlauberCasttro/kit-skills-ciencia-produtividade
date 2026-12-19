#!/usr/bin/env python3
"""render_check.py — rasteriza o SVG para inspeção visual obrigatória.

Uso: python3 render_check.py diagrama.svg [outdir]
Gera: <outdir>/full.png (2x) + um crop por zona detectada (rects class="zone").
Saia deste script direto para a ferramenta de leitura de imagem — olhe TUDO.
"""
import re, sys, os

def main():
    if len(sys.argv) < 2:
        sys.exit("uso: render_check.py diagrama.svg [outdir]")
    svg = sys.argv[1]
    outdir = sys.argv[2] if len(sys.argv) > 2 else "/tmp/render-check"
    os.makedirs(outdir, exist_ok=True)
    src = open(svg, encoding="utf-8").read()

    m = re.search(r'viewBox="0 0 (\d+) (\d+)"', src)
    if not m:
        sys.exit("FAIL: viewBox ausente ou não começa em 0 0")
    w, h = int(m.group(1)), int(m.group(2))
    if w != 980:
        print(f"AVISO: largura {w} != 980 (contrato do padrão)")

    try:
        import cairosvg
    except ImportError:
        sys.exit("FAIL: instale cairosvg (pip install cairosvg --break-system-packages)")

    scale = 2
    full = os.path.join(outdir, "full.png")
    cairosvg.svg2png(url=svg, write_to=full, output_width=w * scale)
    print(f"ok: {full}")

    try:
        from PIL import Image
        im = Image.open(full)
        zones = re.findall(r'class="zone"\s+x="(\d+)"\s+y="(\d+)"\s+width="(\d+)"\s+height="(\d+)"', src)
        for i, (zx, zy, zw, zh) in enumerate(zones, 1):
            zy, zh = int(zy), int(zh)
            crop = im.crop((0, max(0, (zy - 8) * scale), w * scale, min(h, zy + zh + 8) * scale))
            p = os.path.join(outdir, f"zona{i}.png")
            crop.save(p)
            print(f"ok: {p}")
        if not zones:
            print("AVISO: nenhuma zona detectada — o padrão pede zonas numeradas")
    except ImportError:
        print("AVISO: Pillow ausente — sem crops por zona; inspecione o full.png")

    for token, msg in [("#2e7d4f", "verde do padrão"), ('class="zone"', "zonas"),
                       ('class="znum"', "números de zona"), ("e2e2da", "linha da legenda")]:
        if token not in src:
            print(f"AVISO: {msg} ausente ({token})")
    print("Agora ABRA e olhe as imagens — colisão de texto = corrigir e re-rodar.")

if __name__ == "__main__":
    main()
