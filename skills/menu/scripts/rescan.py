#!/usr/bin/env python3
"""Lista skills instaladas na mesma pasta de skills que ainda não constam no menu."""
from pathlib import Path
import re

menu_dir = Path(__file__).resolve().parents[1]
skills_root = menu_dir.parent
ref_dir = menu_dir / "references"

known = {"menu"}
for ref in ref_dir.glob("*.md"):
    known.update(re.findall(r"`([a-zA-Z0-9_-]+)`", ref.read_text(encoding="utf-8", errors="ignore")))

installed = sorted(
    p.name for p in skills_root.iterdir()
    if p.is_dir() and (p / "SKILL.md").is_file()
)
extra = [s for s in installed if s not in known]

print(f"Total de skills instaladas em {skills_root}: {len(installed)}")
if extra:
    print(f"Novas skills encontradas fora das 9 categorias ({len(extra)}):")
    for s in extra:
        print(f"  - {s}")
else:
    print("Todas as skills instaladas já estão catalogadas no menu!")
