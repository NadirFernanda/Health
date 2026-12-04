import { NextRequest } from "next/server";
import { requireSession, getProfissionalFromSession, getClinicaFromSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const avaliacaoSchema = z.object({
  estrelas: z.number().int().min(1).max(5),
  comentario: z.string().max(1000).optional(),
  alvoClinicaId: z.string().optional(),
  alvoMedicoId: z.string().optional(),
  salaId: z.string().optional(),
  plantaoId: z.string().optional(),
  tipo: z.enum(["TURNO", "SALA"]).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if (auth instanceof Response) return auth;
  const { session } = auth;

  let rawBody: unknown;
  try { rawBody = await request.json(); } catch { return Response.json({ error: "Body inválido" }, { status: 400 }); }
  const parsed = avaliacaoSchema.safeParse(rawBody);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  const { estrelas, comentario, alvoClinicaId, alvoMedicoId, salaId, plantaoId, tipo } = parsed.data;

  let autorId: string | undefined;
  if (session.role === "MEDICO") {
    const prof = await getProfissionalFromSession(session);
    if (!prof) return Response.json({ error: "Perfil não encontrado" }, { status: 404 });
    autorId = prof.id;

    if (salaId && !plantaoId && !alvoClinicaId && !alvoMedicoId && (!tipo || tipo === "SALA")) {
      const reserva = await prisma.reservaSala.findFirst({
        where: { salaId, profissionalId: prof.id, estado: "CONCLUIDA" },
        select: { id: true },
      });
      if (!reserva) return Response.json({ error: "Só podes avaliar uma sala após concluir a reserva" }, { status: 403 });
    } else if (plantaoId && alvoClinicaId && !salaId && !alvoMedicoId && (!tipo || tipo === "TURNO")) {
      const candidatura = await prisma.candidatura.findFirst({
        where: {
          plantaoId,
          profissionalId: prof.id,
          estado: { in: ["ACEITE", "CONCLUIDO"] },
          plantao: { clinicaId: alvoClinicaId, estado: "CONCLUIDO" },
        },
        select: { id: true },
      });
      if (!candidatura) return Response.json({ error: "Só podes avaliar a clínica após concluir o plantão" }, { status: 403 });
    } else {
      return Response.json({ error: "Destino da avaliação inválido" }, { status: 400 });
    }

    const duplicado = await prisma.avaliacao.findFirst({
      where: { autorId: prof.id, ...(salaId ? { salaId } : { plantaoId, alvoClinicaId }) },
      select: { id: true },
    });
    if (duplicado) return Response.json({ error: "Já avaliaste este serviço" }, { status: 409 });
  } else if (session.role === "CLINICA") {
    if (!alvoMedicoId || !plantaoId || salaId || alvoClinicaId || (tipo && tipo !== "TURNO")) {
      return Response.json({ error: "Destino da avaliação inválido" }, { status: 400 });
    }
    const clinica = await getClinicaFromSession(session);
    if (!clinica) return Response.json({ error: "Clínica não encontrada" }, { status: 404 });
    const candidatura = await prisma.candidatura.findFirst({
      where: {
        plantaoId,
        profissionalId: alvoMedicoId,
        estado: { in: ["ACEITE", "CONCLUIDO"] },
        plantao: { clinicaId: clinica.id, estado: "CONCLUIDO" },
      },
      select: { id: true },
    });
    if (!candidatura) return Response.json({ error: "Só podes avaliar após o plantão ser concluído" }, { status: 403 });
    const duplicado = await prisma.avaliacao.findFirst({
      where: { alvoMedicoId, plantaoId },
      select: { id: true },
    });
    if (duplicado) return Response.json({ error: "Este profissional já foi avaliado neste plantão" }, { status: 409 });
  } else {
    return Response.json({ error: "Sem permissão para avaliar" }, { status: 403 });
  }

  const avaliacao = await prisma.avaliacao.create({
    data: {
      estrelas,
      comentario,
      autorId,
      avaliadorUserId: session.id,
      alvoClinicaId,
      alvoMedicoId,
      salaId,
      plantaoId,
      tipo: tipo ?? (salaId ? "SALA" : "TURNO"),
    },
  });

  // Recalcular rating do alvo em paralelo
  const updates: Promise<unknown>[] = [];

  if (alvoClinicaId) {
    updates.push(
      prisma.avaliacao
        .aggregate({ where: { alvoClinicaId }, _avg: { estrelas: true }, _count: { estrelas: true } })
        .then((s) =>
          prisma.clinica.update({
            where: { id: alvoClinicaId },
            data: { rating: s._avg.estrelas ?? 0, totalAvaliacoes: s._count.estrelas },
          })
        )
    );
  }
  if (alvoMedicoId) {
    updates.push(
      prisma.avaliacao
        .aggregate({ where: { alvoMedicoId }, _avg: { estrelas: true }, _count: { estrelas: true } })
        .then((s) =>
          prisma.profissional.update({
            where: { id: alvoMedicoId },
            data: { rating: s._avg.estrelas ?? 0, totalAvaliacoes: s._count.estrelas },
          })
        )
    );
  }
  if (salaId) {
    updates.push(
      prisma.avaliacao
        .aggregate({ where: { salaId }, _avg: { estrelas: true }, _count: { estrelas: true } })
        .then((s) =>
          prisma.sala.update({
            where: { id: salaId },
            data: { avaliacaoMedia: s._avg.estrelas ?? 0, totalAvaliacoes: s._count.estrelas },
          })
        )
    );
  }

  await Promise.all(updates);

  return Response.json({ id: avaliacao.id }, { status: 201 });
}
