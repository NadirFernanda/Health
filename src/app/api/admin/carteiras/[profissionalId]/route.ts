import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ profissionalId: string }> }
) {
  const auth = await requireAdminAccess("financeiro", "read");
  if (auth instanceof Response) return auth;

  const { profissionalId } = await params;

  const prof = await prisma.profissional.findUnique({
    where: { id: profissionalId },
    select: {
      id: true,
      nome: true,
      especialidade: true,
      saldoCarteira: true,
      saldoCarteiraCentavos: true,
      user: { select: { email: true, phone: true } },
      transacoes: {
        orderBy: { criadoEm: "desc" },
        take: 100,
        select: {
          id: true,
          tipo: true,
          descricao: true,
          estado: true,
          criadoEm: true,
          valorCentavos: true,
          referencia: true,
        },
      },
      saques: {
        orderBy: { criadoEm: "desc" },
        take: 50,
        select: {
          id: true,
          valorAoa: true,
          estado: true,
          dadosBancarios: true,
          motivoRejeicao: true,
          adminId: true,
          criadoEm: true,
          processadoEm: true,
        },
      },
    },
  });

  if (!prof) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  const saldoCentavos = Number(prof.saldoCarteiraCentavos ?? 0n);
  const saldo = saldoCentavos > 0 ? saldoCentavos / 100 : (prof.saldoCarteira ?? 0);

  const pendente = prof.transacoes
    .filter((t) => t.tipo === "CREDITO" && t.estado === "PENDENTE")
    .reduce((s, t) => s + Number(t.valorCentavos) / 100, 0);

  return NextResponse.json({
    id: prof.id,
    nome: prof.nome,
    especialidade: prof.especialidade,
    email: prof.user.email,
    telefone: prof.user.phone,
    saldo,
    pendente,
    transacoes: prof.transacoes.map(({ valorCentavos, ...t }) => ({
      ...t,
      criadoEm: t.criadoEm.toISOString(),
      valorAoa: Number(valorCentavos) / 100,
    })),
    saques: prof.saques.map((s) => ({
      ...s,
      criadoEm: s.criadoEm.toISOString(),
      processadoEm: s.processadoEm?.toISOString() ?? null,
    })),
  });
}
