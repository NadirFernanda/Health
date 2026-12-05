import { NextRequest } from "next/server";
import { requireSession, getProfissionalFromSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { sendPushToUser } from "@/lib/push";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("MEDICO");
  if (auth instanceof Response) return auth;
  const prof = await getProfissionalFromSession(auth.session);
  if (!prof) return Response.json({ error: "Perfil não encontrado" }, { status: 404 });

  const { id: plantaoId } = await params;

  // Garantir que o plantão pertence a este médico
  const plantao = await prisma.plantao.findFirst({
    where: { id: plantaoId, profissionalPublicadorId: prof.id },
  });
  if (!plantao) return Response.json({ error: "Não encontrado" }, { status: 404 });

  const candidaturas = await prisma.candidatura.findMany({
    where: { plantaoId },
    include: { profissional: true },
    orderBy: { criadoEm: "desc" },
  });

  return Response.json(
    candidaturas.map((c) => ({
      id: c.id,
      estado: c.estado,
      criadoEm: c.criadoEm.toISOString(),
      profissional: {
        id: c.profissional.id,
        nome: c.profissional.nome,
        tipo: c.profissional.tipo,
        especialidade: c.profissional.especialidade,
        numeroSinome: c.profissional.numeroSinome ?? "",
        rating: c.profissional.rating,
        totalAvaliacoes: c.profissional.totalAvaliacoes,
        totalPlantoes: c.profissional.totalPlantoes,
        verified: c.profissional.verified,
        bio: c.profissional.bio ?? "",
      },
    }))
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession("MEDICO");
  if (auth instanceof Response) return auth;
  const prof = await getProfissionalFromSession(auth.session);
  if (!prof) return Response.json({ error: "Perfil não encontrado" }, { status: 404 });

  const { id: plantaoId } = await params;
  const { candidaturaId, estado } = await request.json();

  if (!candidaturaId || !["CONTRATO_PENDENTE", "ACEITE", "RECUSADO"].includes(estado)) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  // Verificar que a candidatura pertence a um plantão publicado por este médico
  const candidatura = await prisma.candidatura.findFirst({
    where: {
      id: candidaturaId,
      plantaoId,
      plantao: { profissionalPublicadorId: prof.id },
    },
    include: { plantao: true, profissional: true },
  });
  if (!candidatura) return Response.json({ error: "Não encontrado" }, { status: 404 });

  if (estado === "CONTRATO_PENDENTE") {
    const pushData = {
      userId: candidatura.profissional.userId,
      title: "Contrato para assinar",
      body: `O médico aceitou a sua candidatura para o plantão de ${candidatura.plantao.especialidade}.`,
      href: `/medico/plantoes/${plantaoId}/contrato`,
    };
    await prisma.$transaction(async (tx) => {
      await tx.candidatura.update({
        where: { id: candidaturaId },
        data: { estado: "CONTRATO_PENDENTE", contratoGeradoEm: new Date() },
      });

      // Close the shift immediately so no new applications arrive while contract is pending
      const claimed = await tx.candidatura.count({
        where: { plantaoId, estado: { in: ["CONTRATO_PENDENTE", "ACEITE"] } },
      });
      if (claimed >= candidatura.plantao.vagas) {
        await tx.plantao.update({ where: { id: plantaoId }, data: { estado: "FECHADO" } });
        await tx.candidatura.updateMany({
          where: { plantaoId, estado: "PENDENTE" },
          data: { estado: "RECUSADO", respondidoEm: new Date() },
        });
      }

      await tx.notificacao.create({
        data: {
          userId: pushData.userId,
          tipo: "CONTRATO",
          titulo: pushData.title,
          corpo: pushData.body,
          href: pushData.href,
        },
      });
    });
    sendPushToUser(pushData.userId, { title: pushData.title, body: pushData.body, href: pushData.href, tag: "CONTRATO" }).catch(() => {});
    return Response.json({ estado: "CONTRATO_PENDENTE" });
  }

  if (estado === "RECUSADO") {
    const pushData = {
      userId: candidatura.profissional.userId,
      title: "Candidatura não seleccionada",
      body: `A tua candidatura para o plantão de ${candidatura.plantao.especialidade} não foi seleccionada.`,
      href: "/medico/buscar",
    };
    await prisma.$transaction(async (tx) => {
      await tx.candidatura.update({
        where: { id: candidaturaId },
        data: { estado: "RECUSADO", respondidoEm: new Date() },
      });
      await tx.notificacao.create({
        data: {
          userId: pushData.userId,
          tipo: "CANDIDATURA",
          titulo: pushData.title,
          corpo: pushData.body,
          href: pushData.href,
        },
      });
    });
    sendPushToUser(pushData.userId, { title: pushData.title, body: pushData.body, href: pushData.href, tag: "CANDIDATURA" }).catch(() => {});
    return Response.json({ estado: "RECUSADO" });
  }

  // ACEITE direto (legado — mantido para compatibilidade)
  if (candidatura.estado !== "PENDENTE" && candidatura.estado !== "CONTRATO_PENDENTE") {
    return Response.json({ error: "Esta candidatura já foi respondida." }, { status: 409 });
  }
  try {
  await prisma.$transaction(async (tx) => {
    const pagamento = await tx.pagamento.findFirst({
      where: {
        plantaoId,
        tipo: "TURNO",
        estado: "CONFIRMADO",
        candidaturaId: null,
        beneficiarioProfissionalId: null,
      },
    });
    if (!pagamento) throw new Error("Pagamento do plantão não confirmado");

    const aceite = await tx.candidatura.updateMany({
      where: { id: candidaturaId, estado: { in: ["PENDENTE", "CONTRATO_PENDENTE"] } },
      data: { estado: "ACEITE", respondidoEm: new Date() },
    });
    if (aceite.count !== 1) throw new Error("Candidatura já respondida");
    const updatedPlantao = await tx.plantao.update({
      where: { id: plantaoId },
      data: { vagasPreenchidas: { increment: 1 } },
      select: { vagasPreenchidas: true, vagas: true },
    });
    if (updatedPlantao.vagasPreenchidas >= updatedPlantao.vagas) {
      await tx.plantao.update({ where: { id: plantaoId }, data: { estado: "FECHADO" } });
      await tx.candidatura.updateMany({
        where: { plantaoId, estado: "PENDENTE", id: { not: candidaturaId } },
        data: { estado: "RECUSADO", respondidoEm: new Date() },
      });
    }
    const atribuido = await tx.pagamento.updateMany({
      where: { id: pagamento.id, candidaturaId: null, beneficiarioProfissionalId: null, estado: "CONFIRMADO" },
      data: { candidaturaId, beneficiarioProfissionalId: candidatura.profissionalId },
    });
    if (atribuido.count !== 1) throw new Error("Pagamento já atribuído a outra candidatura");
  });
  } catch (error) {
    if (error instanceof Error && ["Pagamento do plantão não confirmado", "Candidatura já respondida", "Pagamento já atribuído a outra candidatura"].includes(error.message)) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  return Response.json({ id: candidaturaId, estado: "ACEITE" });
}
