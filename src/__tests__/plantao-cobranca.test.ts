import { describe, expect, it } from "vitest";
import { calcularCobrancaPlantao } from "@/lib/plantao-cobranca";

describe("cobrança de plantões por vaga", () => {
  it("cobra o total das vagas e reserva uma parcela igual para cada profissional", () => {
    const cobranca = calcularCobrancaPlantao(20_000, 2);
    expect(cobranca).toEqual({
      valorTotal: 40_000,
      comissaoTotal: 4_000,
      liquidoTotal: 36_000,
      comissaoPorVaga: 2_000,
      liquidoPorVaga: 18_000,
    });
  });

  it("arredonda a comissão por profissional antes de multiplicar pelas vagas", () => {
    const cobranca = calcularCobrancaPlantao(1_005, 3);
    expect(cobranca.comissaoPorVaga).toBe(101);
    expect(cobranca.comissaoTotal).toBe(303);
    expect(cobranca.valorTotal).toBe(cobranca.comissaoTotal + cobranca.liquidoTotal);
  });

  it("rejeita valores que não cabem com segurança no cálculo", () => {
    expect(() => calcularCobrancaPlantao(10_000, 0)).toThrow();
    expect(() => calcularCobrancaPlantao(Number.MAX_SAFE_INTEGER, 2)).toThrow();
  });
});
