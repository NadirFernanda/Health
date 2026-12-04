import Link from "next/link";
import { notFound } from "next/navigation";
import { ReviewForm } from "@/components/review-form";
import { getClinicaFromSession, requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

export default async function AvaliarProfissional({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ profissional?: string }>;
}) {
  const auth = await requireSession("CLINICA");
  if (auth instanceof Response) notFound();
  const clinica = await getClinicaFromSession(auth.session);
  if (!clinica) notFound();
  const { id } = await params;
  const { profissional } = await searchParams;

  const plantao = await prisma.plantao.findFirst({
    where: { id, clinicaId: clinica.id, estado: "CONCLUIDO" },
    select: {
      especialidade: true,
      candidaturas: {
        where: { estado: { in: ["ACEITE", "CONCLUIDO"] } },
        select: { profissionalId: true, profissional: { select: { nome: true } } },
      },
    },
  });
  if (!plantao) notFound();
  const escolhido = typeof profissional === "string"
    ? plantao.candidaturas.find((item) => item.profissionalId === profissional)
    : plantao.candidaturas.length === 1 ? plantao.candidaturas[0] : null;

  if (!escolhido) {
    return (
      <div className="mx-auto max-w-lg space-y-3 p-5">
        <h1 className="text-lg font-bold">Escolha o profissional a avaliar</h1>
        {plantao.candidaturas.map((item) => (
          <Link
            key={item.profissionalId}
            href={`/clinica/plantoes/${id}/avaliar?profissional=${item.profissionalId}`}
            className="block rounded-xl border border-gray-200 bg-white p-4 text-sm font-semibold text-[#0B3C74]"
          >
            {item.profissional.nome}
          </Link>
        ))}
        {plantao.candidaturas.length === 0 && <p className="text-sm text-gray-500">Não há profissionais elegíveis para avaliação.</p>}
      </div>
    );
  }

  return (
    <ReviewForm
      title="Avaliar profissional"
      subject={escolhido.profissional.nome}
      detail={plantao.especialidade}
      backHref={`/clinica/plantoes/${id}`}
      payload={{ plantaoId: id, alvoMedicoId: escolhido.profissionalId, tipo: "TURNO" }}
    />
  );
}
