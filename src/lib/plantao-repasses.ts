import type { Prisma } from "@/generated/prisma/client";
import { criarNotificacaoComPush } from "@/lib/push";
import { recalculateRevenueForProfessional } from "@/lib/payment-service";
import { calcularCobrancaPlantao } from "@/lib/plantao-cobranca";

export class RepasseIndisponivel extends Error {}
export class RepasseEmDisputa extends RepasseIndisponivel {}

export async function reservarRepasse(
  tx: Prisma.TransactionClient,
  dados: { plantaoId: string; candidaturaId: string; profissionalId: string; valorPorVaga: number; vagas: number },
) {
  const cobranca = calcularCobrancaPlantao(dados.valorPorVaga, dados.vagas);
  const pagamento = await tx.pagamento.findFirst({
    where: {
      plantaoId: dados.plantaoId,
      tipo: "TURNO",
      estado: "CONFIRMADO",
      candidaturaId: null,
      beneficiarioProfissionalId: null,
      valorBrutoAoa: { gte: cobranca.valorTotal },
    },
    orderBy: { criadoEm: "asc" },
  });
  if (!pagamento) throw new RepasseIndisponivel("Pagamento integral do plantão ainda não confirmado.");

  return tx.repassePlantao.create({
    data: {
      plantaoId: dados.plantaoId,
      candidaturaId: dados.candidaturaId,
      profissionalId: dados.profissionalId,
      pagamentoOrigemId: pagamento.id,
      valorBrutoAoa: dados.valorPorVaga,
      comissaoAoa: cobranca.comissaoPorVaga,
      valorLiquidoAoa: cobranca.liquidoPorVaga,
    },
  });
}

/** Chamar dentro de transação. O update condicional impede crédito duplicado. */
export async function liberarRepasse(tx: Prisma.TransactionClient, repasseId: string) {
  const repasse = await tx.repassePlantao.findUnique({
    where: { id: repasseId },
    include: {
      pagamentoOrigem: { select: { estado: true } },
      candidatura: { select: { estado: true } },
      profissional: { select: { userId: true } },
      plantao: { select: { especialidade: true } },
    },
  });
  if (!repasse) throw new RepasseIndisponivel("Repasse não encontrado.");
  if (repasse.pagamentoOrigem.estado !== "CONFIRMADO") {
    throw new RepasseIndisponivel("A transferência do plantão ainda não foi confirmada.");
  }
  if (!["ACEITE", "CONCLUIDO"].includes(repasse.candidatura.estado)) {
    throw new RepasseIndisponivel("A candidatura já não está activa para receber este pagamento.");
  }
  const disputasAbertas = await tx.disputa.count({
    where: { candidaturaId: repasse.candidaturaId, estado: { in: ["ABERTA", "EM_ANALISE"] } },
  });
  if (disputasAbertas > 0) throw new RepasseEmDisputa("Esta vaga tem uma disputa por resolver.");
  const update = await tx.repassePlantao.updateMany({
    where: { id: repasseId, liberadoEm: null },
    data: { liberadoEm: new Date() },
  });
  if (update.count !== 1) return false;

  await tx.profissional.update({
    where: { id: repasse.profissionalId },
    data: {
      saldoCarteira: { increment: repasse.valorLiquidoAoa },
      saldoCarteiraCentavos: { increment: BigInt(repasse.valorLiquidoAoa) * 100n },
      totalPlantoes: { increment: 1 },
    },
  });
  await tx.transacaoCarteira.create({
    data: {
      profissionalId: repasse.profissionalId,
      tipo: "CREDITO",
      valorCentavos: BigInt(repasse.valorLiquidoAoa) * 100n,
      descricao: `Plantão concluído — ${repasse.plantao.especialidade} — ${repasse.valorLiquidoAoa.toLocaleString()} AOA`,
      referencia: repasse.candidaturaId,
      estado: "PROCESSADO",
    },
  });
  await recalculateRevenueForProfessional(repasse.profissionalId, tx as never);
  await criarNotificacaoComPush(tx, {
    userId: repasse.profissional.userId,
    tipo: "PAGAMENTO",
    titulo: "Pagamento recebido!",
    corpo: `Recebeste ${repasse.valorLiquidoAoa.toLocaleString()} AOA pelo plantão de ${repasse.plantao.especialidade}. O valor está disponível na tua carteira.`,
    href: "/medico/ganhos",
  });
  return true;
}
