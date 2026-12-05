import Link from "next/link";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/nav";
import { getClinicaFromSession, requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

const money = new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA", maximumFractionDigits: 0 });

export default async function SalasDaClinica() {
  const auth = await requireSession("CLINICA");
  if (auth instanceof Response) notFound();
  const clinica = await getClinicaFromSession(auth.session);
  if (!clinica) notFound();

  const salas = await prisma.sala.findMany({
    where: { clinicaId: clinica.id },
    select: {
      id: true, nome: true, tipo: true, zona: true, precoPorHora: true,
      disponivel: true, _count: { select: { reservas: true } },
    },
    orderBy: { criadoEm: "desc" },
  });

  return (
    <div className="lg:mx-auto lg:max-w-5xl">
      <TopBar titulo="Salas da clínica" back="/clinica" />
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-5 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        <Link href="/clinica/salas/nova" className="block rounded-xl bg-[#0B3C74] px-4 py-3 text-center text-sm font-bold text-white lg:col-span-2">
          Publicar nova sala
        </Link>
        {salas.map((sala) => (
          <Link key={sala.id} href={`/clinica/salas/${sala.id}`} className="block rounded-2xl border border-gray-100 bg-white p-4">
            <div className="flex justify-between gap-4">
              <div>
                <h2 className="font-semibold text-gray-900">{sala.nome}</h2>
                <p className="mt-1 text-xs text-gray-500">{sala.zona} · {sala.tipo.replaceAll("_", " ")}</p>
                <p className="mt-2 text-xs text-gray-500">{sala._count.reservas} reserva(s)</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-[#0B3C74]">{money.format(sala.precoPorHora)}/h</p>
                <p className="mt-1 text-xs text-gray-500">{sala.disponivel ? "Disponível" : "Indisponível"}</p>
              </div>
            </div>
          </Link>
        ))}
        {salas.length === 0 && (
          <p className="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-500 lg:col-span-2">
            Ainda não há salas publicadas pela clínica.
          </p>
        )}
      </div>
    </div>
  );
}
