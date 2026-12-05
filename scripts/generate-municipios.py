"""Gera a lista de municípios usada nos formulários a partir do CSV versionado."""

import csv
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "municipios-angola.csv"
TARGET = ROOT / "src" / "lib" / "municipios-angola.ts"

by_province = defaultdict(list)
with SOURCE.open(encoding="utf-8-sig", newline="") as source:
    for row in csv.DictReader(source):
        province = row["provincia"].strip()
        municipality = row["municipio"].strip()
        if not province or not municipality or municipality in by_province[province]:
            raise ValueError(f"Linha de município inválida ou duplicada: {row}")
        by_province[province].append(municipality)

if len(by_province) != 21 or sum(map(len, by_province.values())) != 326:
    raise ValueError("A lista deve conter 21 províncias e 326 municípios")

rows = [
    "// Fonte: Lei n.º 14/24 de Angola. Transcrição: data/municipios-angola.csv.",
    "// Gerado por scripts/generate-municipios.py; não editar manualmente.",
    'import { PROVINCIAS_ANGOLA } from "./provincias-angola";',
    "",
    "export const MUNICIPIOS_POR_PROVINCIA: Record<(typeof PROVINCIAS_ANGOLA)[number], readonly string[]> = {",
]
for province, municipalities in sorted(by_province.items()):
    values = ", ".join(json.dumps(name, ensure_ascii=False) for name in municipalities)
    rows.append(f"  {json.dumps(province, ensure_ascii=False)}: [{values}],")
rows.extend(["};", "", "export function municipioPertenceAProvincia(provincia: string, municipio: string): boolean {", "  return Object.hasOwn(MUNICIPIOS_POR_PROVINCIA, provincia) && MUNICIPIOS_POR_PROVINCIA[provincia as keyof typeof MUNICIPIOS_POR_PROVINCIA].includes(municipio);", "}", ""])
TARGET.write_text("\n".join(rows), encoding="utf-8")
