import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const s = await prisma.sala.findUnique({
    where: { id },
    include: { clinica: true, consultorio: true },
  });

  if (!s) return Response.json({ error: "Não encontrado" }, { status: 404 });

  return Response.json({
    id: s.id,
    nome: s.nome,
    tipo: s.tipo,
    precoPorHora: s.precoPorHora,
    precoPorHoraCentavos: s.precoPorHoraCentavos?.toString() ?? null,
    zona: s.zona,
    descricao: s.descricao ?? "",
    disponivel: s.disponivel,
    avaliacaoMedia: s.avaliacaoMedia,
    totalAvaliacoes: s.totalAvaliacoes,
    clinica: s.clinica
      ? { id: s.clinica.id, nome: s.clinica.nome, cidade: s.clinica.cidade, provincia: s.clinica.provincia, morada: s.clinica.morada, verified: s.clinica.verified, rating: s.clinica.rating }
      : null,
    consultorio: s.consultorio
      ? { id: s.consultorio.id, nome: s.consultorio.nome, cidade: s.consultorio.cidade, provincia: s.consultorio.provincia, morada: s.consultorio.morada, verified: s.consultorio.verified, rating: s.consultorio.rating }
      : null,
    proprietario: s.clinica
      ? { id: s.clinica.id, nome: s.clinica.nome, cidade: s.clinica.cidade, provincia: s.clinica.provincia, morada: s.clinica.morada, verified: s.clinica.verified, rating: s.clinica.rating }
      : s.consultorio
      ? { id: s.consultorio.id, nome: s.consultorio.nome, cidade: s.consultorio.cidade, provincia: s.consultorio.provincia, morada: s.consultorio.morada, verified: s.consultorio.verified, rating: s.consultorio.rating }
      : null,
    equipamentos: {
      maca: s.maca, estetoscopio: s.estetoscopio, tensiometro: s.tensiometro,
      termometro: s.termometro, computador: s.computador, materiaisBasicos: s.materiaisBasicos,
      nebulizador: s.nebulizador, oximetro: s.oximetro, glucometro: s.glucometro, desfibrilador: s.desfibrilador,
    },
  });
}
