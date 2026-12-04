import { notFound } from "next/navigation";
import { TopBar } from "@/components/nav";
import { getClinicaFromSession, requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

const money = new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA", maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat("pt-AO", { dateStyle: "medium" });

export default async function DetalheSalaClinica({ params }: { params: Promise<{ id: string }> }) {
  const auth = await requireSession("CLINICA");
  if (auth instanceof Response) notFound();
  const clinica = await getClinicaFromSession(auth.session);
  if (!clinica) notFound();
  const { id } = await params;

  const sala = await prisma.sala.findFirst({
    where: { id, clinicaId: clinica.id },
    include: {
      reservas: {
        select: {
          id: true, data: true, horaInicio: true, duracaoHoras: true, estado: true,
          profissional: { select: { nome: true } },
        },
        orderBy: { data: "desc" },
        take: 20,
      },
    },
  });
  if (!sala) notFound();

  return (
    <div>
      <TopBar titulo={sala.nome} back="/clinica/salas" />
      <div className="mx-auto max-w-xl space-y-5 px-4 py-5">
        <section className="rounded-2xl border border-gray-100 bg-white p-4">
          <h1 className="text-lg font-bold text-gray-900">{sala.nome}</h1>
          <p className="mt-1 text-sm text-gray-500">{sala.tipo.replaceAll("_", " ")} · {sala.zona}</p>
          <p className="mt-3 text-sm font-bold text-[#0B3C74]">{money.format(sala.precoPorHora)} por hora</p>
          <p className="mt-2 text-sm text-gray-600">{sala.descricao || "Sem descrição."}</p>
          <p className="mt-2 text-xs text-gray-500">{sala.disponivel ? "Disponível para reserva" : "Indisponível"}</p>
        </section>
        <section>
          <h2 className="mb-2 text-sm font-bold text-gray-900">Reservas recentes</h2>
          <div className="space-y-2">
            {sala.reservas.map((reserva) => (
              <div key={reserva.id} className="rounded-xl border border-gray-100 bg-white p-4 text-sm">
                <p className="font-semibold text-gray-900">{reserva.profissional.nome}</p>
                <p className="mt-1 text-xs text-gray-500">
                  {date.format(reserva.data)} · {reserva.horaInicio} · {reserva.duracaoHoras}h
                </p>
                <p className="mt-1 text-xs text-[#0B3C74]">{reserva.estado.replaceAll("_", " ")}</p>
              </div>
            ))}
            {sala.reservas.length === 0 && <p className="rounded-xl bg-white p-4 text-sm text-gray-500">Ainda não há reservas.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
