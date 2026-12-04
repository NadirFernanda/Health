import { notFound } from "next/navigation";
import { ReviewForm } from "@/components/review-form";
import { getProfissionalFromSession, requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

export default async function AvaliarPlantaoMedico({ params }: { params: Promise<{ id: string }> }) {
  const auth = await requireSession("MEDICO");
  if (auth instanceof Response) notFound();
  const prof = await getProfissionalFromSession(auth.session);
  if (!prof) notFound();
  const { id } = await params;

  const candidatura = await prisma.candidatura.findFirst({
    where: {
      plantaoId: id,
      profissionalId: prof.id,
      estado: { in: ["ACEITE", "CONCLUIDO"] },
      plantao: { estado: "CONCLUIDO", clinicaId: { not: null } },
    },
    select: {
      plantao: {
        select: {
          clinicaId: true,
          especialidade: true,
          clinica: { select: { nome: true } },
        },
      },
    },
  });
  if (!candidatura?.plantao.clinicaId || !candidatura.plantao.clinica) notFound();

  return (
    <ReviewForm
      title="Avaliar plantão"
      subject={candidatura.plantao.clinica.nome}
      detail={candidatura.plantao.especialidade}
      backHref={`/medico/plantoes/${id}`}
      payload={{ plantaoId: id, alvoClinicaId: candidatura.plantao.clinicaId, tipo: "TURNO" }}
    />
  );
}
