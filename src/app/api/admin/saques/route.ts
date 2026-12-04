import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const auth = await requireAdminAccess("financeiro", "read");
  if (auth instanceof Response) return auth;

  const saques = await prisma.pedidoSaque.findMany({
    orderBy: { criadoEm: "desc" },
    include: {
      profissional: {
        select: { id: true, nome: true, especialidade: true, user: { select: { email: true } } },
      },
    },
  });

  return NextResponse.json(
    saques.map((s) => ({
      id: s.id,
      estado: s.estado,
      valorAoa: s.valorAoa,
      dadosBancarios: s.dadosBancarios,
      motivoRejeicao: s.motivoRejeicao,
      adminId: s.adminId,
      criadoEm: s.criadoEm.toISOString(),
      processadoEm: s.processadoEm?.toISOString() ?? null,
      profissional: {
        id: s.profissional.id,
        nome: s.profissional.nome,
        especialidade: s.profissional.especialidade,
        email: s.profissional.user.email,
      },
    }))
  );
}
