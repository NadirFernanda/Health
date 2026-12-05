-- A cobrança de plantões novos é feita pelo total de vagas; cada vaga tem uma parcela própria.
ALTER TABLE "Plantao" ADD COLUMN "pagamentoPorVaga" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "RepassePlantao" (
    "id" TEXT NOT NULL,
    "plantaoId" TEXT NOT NULL,
    "candidaturaId" TEXT NOT NULL,
    "profissionalId" TEXT NOT NULL,
    "pagamentoOrigemId" TEXT NOT NULL,
    "valorBrutoAoa" INTEGER NOT NULL,
    "comissaoAoa" INTEGER NOT NULL,
    "valorLiquidoAoa" INTEGER NOT NULL,
    "liberadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RepassePlantao_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RepassePlantao_candidaturaId_key" ON "RepassePlantao"("candidaturaId");
CREATE INDEX "RepassePlantao_plantaoId_liberadoEm_idx" ON "RepassePlantao"("plantaoId", "liberadoEm");
CREATE INDEX "RepassePlantao_pagamentoOrigemId_idx" ON "RepassePlantao"("pagamentoOrigemId");
CREATE INDEX "AuditLog_entity_action_criadoEm_idx" ON "AuditLog"("entity", "action", "criadoEm");

ALTER TABLE "RepassePlantao" ADD CONSTRAINT "RepassePlantao_plantaoId_fkey"
  FOREIGN KEY ("plantaoId") REFERENCES "Plantao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RepassePlantao" ADD CONSTRAINT "RepassePlantao_candidaturaId_fkey"
  FOREIGN KEY ("candidaturaId") REFERENCES "Candidatura"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RepassePlantao" ADD CONSTRAINT "RepassePlantao_profissionalId_fkey"
  FOREIGN KEY ("profissionalId") REFERENCES "Profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RepassePlantao" ADD CONSTRAINT "RepassePlantao_pagamentoOrigemId_fkey"
  FOREIGN KEY ("pagamentoOrigemId") REFERENCES "Pagamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
