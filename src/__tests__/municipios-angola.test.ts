import { describe, expect, it } from "vitest";
import { PROVINCIAS_ANGOLA } from "@/lib/provincias-angola";
import { MUNICIPIOS_POR_PROVINCIA, municipioPertenceAProvincia } from "@/lib/municipios-angola";

describe("municípios de Angola", () => {
  it("cobre as 21 províncias e os 326 municípios sem duplicados", () => {
    expect(Object.keys(MUNICIPIOS_POR_PROVINCIA).sort()).toEqual([...PROVINCIAS_ANGOLA].sort());
    expect(Object.values(MUNICIPIOS_POR_PROVINCIA).reduce((total, municipios) => total + municipios.length, 0)).toBe(326);
    for (const municipios of Object.values(MUNICIPIOS_POR_PROVINCIA)) {
      expect(new Set(municipios).size).toBe(municipios.length);
    }
  });

  it("aceita apenas municípios da província escolhida", () => {
    expect(municipioPertenceAProvincia("Luanda", "Talatona")).toBe(true);
    expect(municipioPertenceAProvincia("Luanda", "Huambo")).toBe(false);
    expect(municipioPertenceAProvincia("", "Talatona")).toBe(false);
  });
});
