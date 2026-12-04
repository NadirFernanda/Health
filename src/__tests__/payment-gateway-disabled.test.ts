import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/pagamentos/[id]/confirmar/route";

describe("unintegrated payment gateway", () => {
  it("never confirms a payment from user-supplied data", async () => {
    const response = await POST();
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: expect.any(String) });
  });
});
