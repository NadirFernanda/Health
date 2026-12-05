/**
 * Integration tests — confirmed master payment and allocation per vacancy.
 *
 * Covers:
 *  - One confirmed incoming payment covers all vacancies
 *  - Signing assigns one allocation per accepted candidature
 *  - Commission is rounded per vacancy, and no unfunded allocation is created
 */
import { vi, describe, it, expect, beforeAll, afterAll } from "vitest";
import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import {
  createTestMedico,
  createTestClinica,
  createTestPlantao,
  mockAuthAs,
  cleanupTestData,
} from "./helpers";

import { POST as submitCandidatura } from "@/app/api/medico/candidaturas/route";
import { PATCH as reviewCandidatura } from "@/app/api/clinica/plantoes/[id]/candidaturas/route";
import { POST as handleContrato } from "@/app/api/contrato/[candidaturaId]/route";
import { POST as liberarPagamento } from "@/app/api/clinica/plantoes/[id]/liberar-pagamento/route";

// ---------------------------------------------------------------------------

function jsonReq(body: unknown) {
  return new Request("http://localhost/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function fullCycle(
  clinicaToken: string,
  medicoToken: string,
  plantaoId: string
): Promise<{ candidaturaId: string }> {
  mockAuthAs(medicoToken);
  const r1 = await submitCandidatura(jsonReq({ plantaoId }) as unknown as NextRequest);
  expect(r1.status).toBe(201);
  const { id: candidaturaId } = await r1.json();

  mockAuthAs(clinicaToken);
  const review = await reviewCandidatura(
    new Request("http://localhost/test", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidaturaId, estado: "CONTRATO_PENDENTE" }),
    }) as unknown as NextRequest,
    { params: Promise.resolve({ id: plantaoId }) }
  );
  expect(review.status).toBe(200);

  mockAuthAs(medicoToken);
  const sign = await handleContrato(jsonReq({ acao: "ASSINAR" }) as unknown as NextRequest, {
    params: Promise.resolve({ candidaturaId }),
  });
  expect(sign.status).toBe(200);

  return { candidaturaId };
}

// ---------------------------------------------------------------------------

describe("Pagamento — cobrança total e repasse por vaga", () => {
  let clinicaData: Awaited<ReturnType<typeof createTestClinica>>;
  let medicoData: Awaited<ReturnType<typeof createTestMedico>>;
  const VALOR = 50_000; // AOA

  beforeAll(async () => {
    clinicaData = await createTestClinica("pag-cli");
    medicoData = await createTestMedico("pag-med");
  });

  afterAll(cleanupTestData);

  it("reserva uma parcela com 10% de comissão e mantém o depósito das duas vagas", async () => {
    const plantao = await createTestPlantao(clinicaData.clinica.id, { valorKwanzas: VALOR });
    const { candidaturaId } = await fullCycle(
      clinicaData.token,
      medicoData.token,
      plantao.id
    );

    const repasse = await prisma.repassePlantao.findUnique({
      where: { candidaturaId }, include: { pagamentoOrigem: true },
    });

    expect(repasse).not.toBeNull();
    expect(repasse!.valorBrutoAoa).toBe(VALOR);
    expect(repasse!.comissaoAoa).toBe(Math.round(VALOR * 0.1));
    expect(repasse!.valorLiquidoAoa).toBe(VALOR - Math.round(VALOR * 0.1));
    expect(repasse!.pagamentoOrigem.valorBrutoAoa).toBe(VALOR * 2);
  });

  it("atribui o repasse ao profissional correto", async () => {
    const plantao = await createTestPlantao(clinicaData.clinica.id, { valorKwanzas: 20_000 });
    const { candidaturaId } = await fullCycle(
      clinicaData.token,
      medicoData.token,
      plantao.id
    );

    const repasse = await prisma.repassePlantao.findUnique({ where: { candidaturaId } });
    expect(repasse!.profissionalId).toBe(medicoData.prof.id);
  });

  it("usa apenas depósito confirmado por transferência bancária", async () => {
    const plantao = await createTestPlantao(clinicaData.clinica.id, { valorKwanzas: 15_000 });
    const { candidaturaId } = await fullCycle(
      clinicaData.token,
      medicoData.token,
      plantao.id
    );

    const repasse = await prisma.repassePlantao.findUnique({ where: { candidaturaId }, include: { pagamentoOrigem: true } });
    expect(repasse!.pagamentoOrigem.estado).toBe("CONFIRMADO");
    expect(repasse!.pagamentoOrigem.metodo).toBe("TRANSFERENCIA_BANCARIA");
    expect(repasse!.pagamentoOrigem.tipo).toBe("TURNO");
  });

  it("cria uma única parcela por candidatura, sem pagamento duplicado", async () => {
    const plantao = await createTestPlantao(clinicaData.clinica.id, { valorKwanzas: 10_000 });
    const { candidaturaId } = await fullCycle(
      clinicaData.token,
      medicoData.token,
      plantao.id
    );

    expect(await prisma.repassePlantao.count({ where: { candidaturaId } })).toBe(1);
    expect(await prisma.pagamento.count({ where: { plantaoId: plantao.id } })).toBe(1);
  });

  it("arredonda a comissão por vaga", async () => {
    // 33 333 AOA → 10% = 3 333.3 → should round to 3 333
    const VALOR_ODD = 33_333;
    const plantao = await createTestPlantao(clinicaData.clinica.id, { valorKwanzas: VALOR_ODD });
    const { candidaturaId } = await fullCycle(
      clinicaData.token,
      medicoData.token,
      plantao.id
    );

    const pag = await prisma.repassePlantao.findUnique({ where: { candidaturaId } });
    expect(pag!.comissaoAoa).toBe(Math.round(VALOR_ODD * 0.1));
    expect(pag!.valorLiquidoAoa).toBe(VALOR_ODD - Math.round(VALOR_ODD * 0.1));
    // Consistency check: bruto = comissao + liquido
    expect(pag!.valorBrutoAoa).toBe(pag!.comissaoAoa + pag!.valorLiquidoAoa);
  });

  it("associa a parcela ao plantão correto", async () => {
    const plantao = await createTestPlantao(clinicaData.clinica.id, { valorKwanzas: 18_000 });
    const { candidaturaId } = await fullCycle(
      clinicaData.token,
      medicoData.token,
      plantao.id
    );

    const pag = await prisma.repassePlantao.findUnique({ where: { candidaturaId } });
    expect(pag!.plantaoId).toBe(plantao.id);
  });

  it("não reserva uma parcela quando o médico recusa o contrato", async () => {
    const plantao = await createTestPlantao(clinicaData.clinica.id, { valorKwanzas: 20_000 });

    // Submit + clinic accepts
    mockAuthAs(medicoData.token);
    const r1 = await submitCandidatura(jsonReq({ plantaoId: plantao.id }) as unknown as NextRequest);
    const { id: candidaturaId } = await r1.json();

    mockAuthAs(clinicaData.token);
    await reviewCandidatura(
      new Request("http://localhost/test", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidaturaId, estado: "CONTRATO_PENDENTE" }),
      }) as unknown as NextRequest,
      { params: Promise.resolve({ id: plantao.id }) }
    );

    // Doctor rejects
    mockAuthAs(medicoData.token);
    await handleContrato(jsonReq({ acao: "RECUSAR" }) as unknown as NextRequest, {
      params: Promise.resolve({ candidaturaId }),
    });

    const count = await prisma.repassePlantao.count({ where: { candidaturaId } });
    expect(count).toBe(0);
  });

  it("impede a assinatura sem depósito confirmado e reverte a transação", async () => {
    const plantao = await createTestPlantao(clinicaData.clinica.id, { financiado: false });
    mockAuthAs(medicoData.token);
    const candidatura = await submitCandidatura(jsonReq({ plantaoId: plantao.id }) as unknown as NextRequest);
    expect(candidatura.status).toBe(201);
    const { id: candidaturaId } = await candidatura.json();

    mockAuthAs(clinicaData.token);
    const review = await reviewCandidatura(new Request("http://localhost/test", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidaturaId, estado: "CONTRATO_PENDENTE" }),
    }) as unknown as NextRequest, { params: Promise.resolve({ id: plantao.id }) });
    expect(review.status).toBe(200);

    mockAuthAs(medicoData.token);
    const assinatura = await handleContrato(jsonReq({ acao: "ASSINAR" }) as unknown as NextRequest, {
      params: Promise.resolve({ candidaturaId }),
    });
    expect(assinatura.status).toBe(409);
    expect((await assinatura.json()).error).toMatch(/não confirmado/i);
    expect((await prisma.candidatura.findUnique({ where: { id: candidaturaId } }))?.estado).toBe("CONTRATO_PENDENTE");
    expect((await prisma.plantao.findUnique({ where: { id: plantao.id } }))?.vagasPreenchidas).toBe(0);
    expect(await prisma.repassePlantao.count({ where: { candidaturaId } })).toBe(0);
  });

  it("liberta o valor uma só vez para a carteira do profissional", async () => {
    const plantao = await createTestPlantao(clinicaData.clinica.id, { valorKwanzas: 20_000 });
    const { candidaturaId } = await fullCycle(clinicaData.token, medicoData.token, plantao.id);
    await prisma.candidatura.update({ where: { id: candidaturaId }, data: { estado: "CONCLUIDO" } });
    const antes = await prisma.profissional.findUniqueOrThrow({ where: { id: medicoData.prof.id } });

    mockAuthAs(clinicaData.token);
    const params = { params: Promise.resolve({ id: plantao.id }) };
    const pedido = () => jsonReq({ candidaturaId }) as unknown as NextRequest;
    const primeiro = await liberarPagamento(pedido(), params);
    const segundo = await liberarPagamento(pedido(), params);
    expect(primeiro.status).toBe(200);
    expect(segundo.status).toBe(409);

    const depois = await prisma.profissional.findUniqueOrThrow({ where: { id: medicoData.prof.id } });
    expect(depois.saldoCarteira - antes.saldoCarteira).toBe(18_000);
    expect(await prisma.transacaoCarteira.count({ where: { referencia: candidaturaId } })).toBe(1);
  });

  it("bloqueia o repasse enquanto a disputa estiver aberta", async () => {
    const plantao = await createTestPlantao(clinicaData.clinica.id, { valorKwanzas: 20_000 });
    const { candidaturaId } = await fullCycle(clinicaData.token, medicoData.token, plantao.id);
    await prisma.candidatura.update({ where: { id: candidaturaId }, data: { estado: "CONCLUIDO" } });
    await prisma.disputa.create({ data: {
      candidaturaId, iniciadoPorId: medicoData.user.id, tipo: "OUTRO", descricao: "Verificar execução do plantão", estado: "ABERTA",
    } });
    const antes = await prisma.profissional.findUniqueOrThrow({ where: { id: medicoData.prof.id } });

    mockAuthAs(clinicaData.token);
    const resposta = await liberarPagamento(jsonReq({ candidaturaId }) as unknown as NextRequest, { params: Promise.resolve({ id: plantao.id }) });
    expect(resposta.status).toBe(409);
    const depois = await prisma.profissional.findUniqueOrThrow({ where: { id: medicoData.prof.id } });
    expect(depois.saldoCarteira).toBe(antes.saldoCarteira);
    expect((await prisma.repassePlantao.findUnique({ where: { candidaturaId } }))?.liberadoEm).toBeNull();
  });
});
