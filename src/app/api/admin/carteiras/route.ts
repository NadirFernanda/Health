import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const auth = await requireAdminAccess("financeiro", "read");
  if (auth instanceof Response) return auth;

  const profissionais = await prisma.profissional.findMany({
    orderBy: { saldoCarteira: "desc" },
    select: {
      id: true,
      nome: true,
      especialidade: true,
      saldoCarteira: true,
      saldoCarteiraCentavos: true,
      user: { select: { email: true } },
      _count: { select: { saques: { where: { estado: "PENDENTE" } } } },
    },
  });

  return NextResponse.json(
    profissionais.map((p) => ({
      id: p.id,
      nome: p.nome,
      especialidade: p.especialidade,
      email: p.user.email,
      saldo: Number(p.saldoCarteiraCentavos ?? 0n) > 0
        ? Number(p.saldoCarteiraCentavos) / 100
        : (p.saldoCarteira ?? 0),
      saquesPendentes: p._count.saques,
    }))
  );
}
