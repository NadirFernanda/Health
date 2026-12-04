import { describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("@/lib/api-auth", () => ({ getAuthSession: vi.fn() }));
vi.mock("@/lib/confirmar-pagamento", () => ({ executarConfirmacao: vi.fn() }));

import { POST } from "@/app/api/pagamentos/[id]/confirmar/route";

describe("simulated payment gateway", () => {
  it("cannot confirm a payment in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PAYMENT_SIMULATION_ENABLED", "true");
    try {
      const response = await POST(
        new Request("http://localhost/api/pagamentos/pay-1/confirmar", {
          method: "POST",
          body: JSON.stringify({ metodo: "MULTICAIXA_EXPRESS", telefone: "923456789" }),
        }) as NextRequest,
        { params: Promise.resolve({ id: "pay-1" }) },
      );
      expect(response.status).toBe(503);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
