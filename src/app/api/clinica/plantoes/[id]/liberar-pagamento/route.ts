import { NextRequest } from "next/server";
import { requireSession, getClinicaFromSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { criarNotificacaoComPush } from "@/lib/push";
import { recalculateRevenueForProfessional } from "@/lib/payment-service";
import { liberarRepasse, RepasseIndisponivel } from "@/lib/plantao-repasses";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("CLINICA");
  if (auth instanceof Response) return auth;

  const clinica = await getClinicaFromSession(auth.session);
  if (!clinica) return Response.json({ error: "Clínica não encontrada" }, { status: 404 });

  const { id: plantaoId } = await params;
  const { candidaturaId } = await request.json() as { candidaturaId: string };

  const candidatura = await prisma.candidatura.findFirst({
    where: {
      id: candidaturaId,
      plantaoId,
      plantao: { clinicaId: clinica.id },
    },
    include: {
      plantao: true,
      profissional: { select: { id: true, userId: true, nome: true } },
    },
  });

  if (!candidatura) {
    return Response.json({ error: "Candidatura não encontrada" }, { status: 404 });
  }

  if (candidatura.estado !== "CONCLUIDO") {
    return Response.json({ error: "O médico ainda não terminou o plantão" }, { status: 409 });
  }

  if (candidatura.plantao.pagamentoPorVaga) {
    const repasse = await prisma.repassePlantao.findUnique({ where: { candidaturaId } });
    if (!repasse || repasse.plantaoId !== plantaoId) {
      return Response.json({ error: "Não há valor reservado para esta vaga." }, { status: 409 });
    }
    let liberado: boolean;
    try {
      liberado = await prisma.$transaction((tx) => liberarRepasse(tx, repasse.id));
    } catch (error) {
      if (error instanceof RepasseIndisponivel) return Response.json({ error: error.message }, { status: 409 });
      throw error;
    }
    if (!liberado) return Response.json({ error: "Pagamento já foi liberado anteriormente" }, { status: 409 });
    return Response.json({ liberado: true, valorLiquidoAoa: repasse.valorLiquidoAoa });
  }

  // Verificar se já foi liberado
  const jaLiberado = await prisma.pagamento.findFirst({
    where: { plantaoId, candidaturaId, liberadoEm: { not: null } },
  });
  if (jaLiberado) {
    return Response.json({ error: "Pagamento já foi liberado anteriormente" }, { status: 409 });
  }

  // Encontrar pagamento existente ou preparar para criar
  const escrow = await prisma.pagamento.findFirst({
    where: { plantaoId, tipo: "TURNO", estado: "CONFIRMADO", liberadoEm: null,
      OR: [{ candidaturaId }, { candidaturaId: null, beneficiarioProfissionalId: null }] },
    orderBy: { criadoEm: "desc" },
  });

  const valorBruto = candidatura.plantao.valorKwanzas;
  const comissao = Math.round(valorBruto * 0.10);
  const valorLiquido = escrow?.valorLiquidoAoa ?? (valorBruto - comissao);
  const profId = candidatura.profissional.id;

  if (!escrow) return Response.json({ error: "Pagamento desta vaga não foi confirmado. Contacte o suporte." }, { status: 409 });
  if (await prisma.disputa.count({ where: { candidaturaId, estado: { in: ["ABERTA", "EM_ANALISE"] } } })) {
    return Response.json({ error: "Esta vaga tem uma disputa por resolver." }, { status: 409 });
  }

  await prisma.$transaction(async (tx) => {
    // 1. Criar ou actualizar o pagamento
    const atualizacao = await tx.pagamento.updateMany({
      where: { id: escrow.id, estado: "CONFIRMADO", liberadoEm: null },
      data: {
        liberadoEm: new Date(),
        beneficiarioProfissionalId: profId,
        candidaturaId,
      },
    });
    if (atualizacao.count !== 1) throw new Error("Pagamento já libertado");

    // 2. Creditar carteira do médico
    await tx.profissional.update({
      where: { id: profId },
      data: {
        saldoCarteira: { increment: valorLiquido },
        saldoCarteiraCentavos: { increment: BigInt(valorLiquido) * 100n },
        totalPlantoes: { increment: 1 },
      },
    });

    // 3. Registar transação
    await tx.transacaoCarteira.create({
      data: {
        profissionalId: profId,
        tipo: "CREDITO",
        valorCentavos: BigInt(valorLiquido) * 100n,
        descricao: `Plantão concluído — ${candidatura.plantao.especialidade} — ${valorLiquido.toLocaleString()} AOA`,
        referencia: plantaoId,
        estado: "PROCESSADO",
      },
    });

    // 4. Recalcular receita
    await recalculateRevenueForProfessional(profId, tx as any);

    // 5. Notificar o médico
    await criarNotificacaoComPush(tx, {
      userId: candidatura.profissional.userId,
      tipo: "PAGAMENTO",
      titulo: "Pagamento recebido!",
      corpo: `Recebeste ${valorLiquido.toLocaleString()} AOA pelo plantão de ${candidatura.plantao.especialidade}. O valor está disponível na tua carteira.`,
      href: `/medico/ganhos`,
    });
  });

  return Response.json({ liberado: true, valorLiquidoAoa: valorLiquido });
}
