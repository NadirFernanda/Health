import { describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const auth = vi.hoisted(() => ({
  requireSession: vi.fn(),
  getClinicaFromSession: vi.fn(),
  getProfissionalFromSession: vi.fn(),
}));
const db = vi.hoisted(() => ({
  createReview: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/lib/api-auth", () => auth);
vi.mock("@/lib/db", () => ({
  prisma: {
    avaliacao: { create: db.createReview },
    $transaction: db.transaction,
  },
}));

import { POST as postReview } from "@/app/api/avaliacoes/route";
import { POST as postShift } from "@/app/api/clinica/plantoes/route";

describe("server-side write validation", () => {
  it("rejects a review of an unrelated clinic without writing", async () => {
    auth.requireSession.mockResolvedValue({ session: { id: "user-1", role: "MEDICO" } });
    auth.getProfissionalFromSession.mockResolvedValue({ id: "prof-1" });
    const response = await postReview(new Request("http://localhost/api/avaliacoes", {
      method: "POST",
      body: JSON.stringify({ estrelas: 5, alvoClinicaId: "unrelated-clinic" }),
    }) as NextRequest);
    expect(response.status).toBe(400);
    expect(db.createReview).not.toHaveBeenCalled();
  });

  it("rejects equipment fields that could overwrite a shift's state", async () => {
    auth.requireSession.mockResolvedValue({ session: { id: "user-2", role: "CLINICA" } });
    auth.getClinicaFromSession.mockResolvedValue({ id: "clinic-1" });
    const response = await postShift(new Request("http://localhost/api/clinica/plantoes", {
      method: "POST",
      body: JSON.stringify({
        especialidade: "Pediatria",
        dataInicio: "2099-01-01T08:00:00.000Z",
        dataFim: "2099-01-01T20:00:00.000Z",
        valorKwanzas: 20000,
        vagas: 1,
        metodo: "TRANSFERENCIA_BANCARIA",
        equipamentos: { estado: "ABERTO" },
      }),
    }) as NextRequest);
    expect(response.status).toBe(400);
    expect(db.transaction).not.toHaveBeenCalled();
  });
});
