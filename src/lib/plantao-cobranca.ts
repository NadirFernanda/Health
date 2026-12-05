/** O valor anunciado é por profissional. A cobrança cobre todas as vagas. */
export function calcularCobrancaPlantao(valorPorVaga: number, vagas: number) {
  if (!Number.isSafeInteger(valorPorVaga) || valorPorVaga <= 0 || !Number.isSafeInteger(vagas) || vagas <= 0) {
    throw new Error("Valor ou número de vagas inválido");
  }
  const valorTotal = valorPorVaga * vagas;
  if (!Number.isSafeInteger(valorTotal)) throw new Error("Valor total inválido");
  const comissaoPorVaga = Math.round(valorPorVaga * 0.1);
  return {
    valorTotal,
    comissaoTotal: comissaoPorVaga * vagas,
    liquidoTotal: (valorPorVaga - comissaoPorVaga) * vagas,
    comissaoPorVaga,
    liquidoPorVaga: valorPorVaga - comissaoPorVaga,
  };
}
