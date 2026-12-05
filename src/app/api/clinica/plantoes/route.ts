import { NextRequest } from "next/server";
import { requireSession, getClinicaFromSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { calcularCobrancaPlantao } from "@/lib/plantao-cobranca";

const EQUIPMENT_KEYS = [
  "maca", "estetoscopio", "tensiometro", "termometro", "computador",
  "materiaisBasicos", "nebulizador", "oximetro", "glucometro", "desfibrilador",
] as const;

function plantaoToJson(p: {
  id: string; tipoProfissional: string; especialidade: string; dataInicio: Date; dataFim: Date; valorKwanzas: number;
  salaId: string | null;
  vagas: number; vagasPreenchidas: number; estado: string; descricao: string | null;
  maca: boolean; estetoscopio: boolean; tensiometro: boolean; termometro: boolean; computador: boolean;
  materiaisBasicos: boolean; nebulizador: boolean; oximetro: boolean; glucometro: boolean; desfibrilador: boolean;
  _count: { candidaturas: number };
}) {
  return {
    id: p.id,
    tipoProfissional: p.tipoProfissional,
    especialidade: p.especialidade,
    salaId: p.salaId,
    dataInicio: p.dataInicio.toISOString(),
    dataFim: p.dataFim.toISOString(),
    valorKwanzas: p.valorKwanzas,
    vagas: p.vagas,
    vagasPreenchidas: p.vagasPreenchidas,
    estado: p.estado,
    descricao: p.descricao ?? "",
    candidatos: p._count.candidaturas,
    equipamentos: {
      maca: p.maca, estetoscopio: p.estetoscopio, tensiometro: p.tensiometro,
      termometro: p.termometro, computador: p.computador, materiaisBasicos: p.materiaisBasicos,
      nebulizador: p.nebulizador, oximetro: p.oximetro, glucometro: p.glucometro, desfibrilador: p.desfibrilador,
    },
  };
}

export async function GET() {
  const auth = await requireSession("CLINICA");
  if (auth instanceof Response) return auth;
  const clinica = await getClinicaFromSession(auth.session);
  if (!clinica) return Response.json({ error: "Clínica não encontrada" }, { status: 404 });

  const plantoes = await prisma.plantao.findMany({
    where: { clinicaId: clinica.id },
    include: { _count: { select: { candidaturas: true } } },
    orderBy: { dataInicio: "desc" },
  });

  return Response.json(plantoes.map(plantaoToJson));
}

export async function POST(request: NextRequest) {
  const auth = await requireSession("CLINICA");
  if (auth instanceof Response) return auth;
  const clinica = await getClinicaFromSession(auth.session);
  if (!clinica) return Response.json({ error: "Clínica não encontrada" }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("body");
    body = parsed;
  } catch {
    return Response.json({ error: "Pedido inválido" }, { status: 400 });
  }
  const { tipoProfissional, especialidade, dataInicio, dataFim, valorKwanzas, vagas, descricao, salaId, equipamentos, metodo } = body;

  if (
    typeof especialidade !== "string" || especialidade.trim().length < 2 || especialidade.length > 100 ||
    typeof dataInicio !== "string" || typeof dataFim !== "string"
  ) {
    return Response.json({ error: "Especialidade ou datas inválidas" }, { status: 400 });
  }
  const inicio = new Date(dataInicio);
  const fim = new Date(dataFim);
  if (!Number.isFinite(inicio.getTime()) || !Number.isFinite(fim.getTime()) || inicio < new Date() || fim <= inicio) {
    return Response.json({ error: "O plantão deve ter início futuro e fim posterior ao início" }, { status: 400 });
  }
  const valorInt = Number(valorKwanzas);
  const vagasInt = Number(vagas);
  if (!Number.isSafeInteger(valorInt) || valorInt <= 0 || !Number.isSafeInteger(vagasInt) || vagasInt < 1 || vagasInt > 100) {
    return Response.json({ error: "Valor ou número de vagas inválido" }, { status: 400 });
  }
  const tipoFinal = tipoProfissional ?? "MEDICO";
  if (!["MEDICO", "ENFERMEIRO", "TECNICO_SAUDE", "OUTRO"].includes(tipoFinal as string)) {
    return Response.json({ error: "Tipo de profissional inválido" }, { status: 400 });
  }
  if (descricao !== undefined && descricao !== null && (typeof descricao !== "string" || descricao.length > 2000)) {
    return Response.json({ error: "Descrição inválida" }, { status: 400 });
  }
  if (salaId !== undefined && salaId !== null) {
    if (typeof salaId !== "string" || !await prisma.sala.findFirst({ where: { id: salaId, clinicaId: clinica.id }, select: { id: true } })) {
      return Response.json({ error: "Sala não pertence à clínica" }, { status: 403 });
    }
  }
  if (equipamentos !== undefined && (typeof equipamentos !== "object" || equipamentos === null || Array.isArray(equipamentos))) {
    return Response.json({ error: "Equipamentos inválidos" }, { status: 400 });
  }
  const equipamentoData: Record<(typeof EQUIPMENT_KEYS)[number], boolean> = {} as Record<(typeof EQUIPMENT_KEYS)[number], boolean>;
  const inputEquipamentos = (equipamentos ?? {}) as Record<string, unknown>;
  if (Object.keys(inputEquipamentos).some((key) => !EQUIPMENT_KEYS.includes(key as (typeof EQUIPMENT_KEYS)[number]))) {
    return Response.json({ error: "Equipamento desconhecido" }, { status: 400 });
  }
  for (const key of EQUIPMENT_KEYS) {
    const value = inputEquipamentos[key];
    if (value !== undefined && typeof value !== "boolean") {
      return Response.json({ error: "Valor de equipamento inválido" }, { status: 400 });
    }
    equipamentoData[key] = value ?? false;
  }

  if (metodo && metodo !== "TRANSFERENCIA_BANCARIA") {
    return Response.json({ error: "Pagamento automático indisponível. Escolha transferência bancária." }, { status: 400 });
  }
  const metodoPagamento = "TRANSFERENCIA_BANCARIA";
  const cobranca = calcularCobrancaPlantao(valorInt, vagasInt);

  const { plantao, pagamento } = await prisma.$transaction(async (tx) => {
    const p = await tx.plantao.create({
      data: {
        clinicaId: clinica.id,
        tipoProfissional: tipoFinal as "MEDICO" | "ENFERMEIRO" | "TECNICO_SAUDE" | "OUTRO",
        especialidade: especialidade.trim(),
        dataInicio: inicio,
        dataFim: fim,
        valorKwanzas: valorInt,
        valorCentavos: BigInt(valorInt) * 100n,
        vagas: vagasInt,
        pagamentoPorVaga: true,
        descricao: typeof descricao === "string" ? descricao : null,
        salaId: typeof salaId === "string" ? salaId : null,
        estado: "AGUARDANDO_PAGAMENTO",
        ...equipamentoData,
      },
    });
    const pag = await tx.pagamento.create({
      data: {
        tipo: "TURNO",
        plantaoId: p.id,
        valorBrutoAoa: cobranca.valorTotal,
        comissaoAoa: cobranca.comissaoTotal,
        valorLiquidoAoa: cobranca.liquidoTotal,
        metodo: metodoPagamento,
        estado: "PENDENTE",
      },
    });
    return { plantao: p, pagamento: pag };
  });

  return Response.json({ id: plantao.id, pagamentoId: pagamento.id, valorKwanzas: cobranca.valorTotal, valorPorVaga: valorInt, metodo: metodoPagamento }, { status: 201 });
}
