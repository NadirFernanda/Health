import { notFound } from "next/navigation";
import { ReviewForm } from "@/components/review-form";
import { getProfissionalFromSession, requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

export default async function AvaliarSala({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reserva?: string }>;
}) {
  const auth = await requireSession("MEDICO");
  if (auth instanceof Response) notFound();
  const prof = await getProfissionalFromSession(auth.session);
  if (!prof) notFound();
  const { id } = await params;
  const { reserva } = await searchParams;

  const booking = await prisma.reservaSala.findFirst({
    where: {
      ...(typeof reserva === "string" ? { id: reserva } : {}),
      salaId: id,
      profissionalId: prof.id,
      estado: "CONCLUIDA",
    },
    select: { sala: { select: { nome: true, zona: true } } },
  });
  if (!booking) notFound();

  return (
    <ReviewForm
      title="Avaliar sala"
      subject={booking.sala.nome}
      detail={booking.sala.zona}
      backHref="/medico/minhas-reservas"
      payload={{ salaId: id, tipo: "SALA" }}
    />
  );
}
