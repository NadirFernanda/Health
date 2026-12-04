import { NextRequest } from "next/server";
import fs from "fs/promises";
import path from "path";
import { privateDocumentPath } from "@/lib/private-files";
import { requireSession, getProfissionalFromSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import {
  validateFileMagicBytes,
  sanitizeFilename,
  ALLOWED_DOC_MIMES,
  ALLOWED_DOC_EXTS,
  ALLOWED_CURRICULO_MIMES,
  ALLOWED_CURRICULO_EXTS,
} from "@/lib/file-validation";

const allowedTipos = [
  "CEDULA_OMA",
  "BI_PASSAPORTE",
  "CURRICULO",
] as const;

type TipoDocumento = (typeof allowedTipos)[number];

export async function GET() {
  const auth = await requireSession("MEDICO");
  if (auth instanceof Response) return auth;

  const prof = await getProfissionalFromSession(auth.session);
  if (!prof) return Response.json({ error: "Perfil não encontrado" }, { status: 404 });

  const documentos = await prisma.documento.findMany({
    where: { profissionalId: prof.id },
    orderBy: { criadoEm: "asc" },
  });

  return Response.json(
    documentos.map((doc) => {
      const raw = doc.ficheiro ?? null;
      // Derive a stable API URL from the stored path /uploads/medicos/{profId}/{filename}
      const url = raw ? `/api/files${raw.replace("/uploads", "")}` : null;
      return {
        id: doc.id,
        tipo: doc.tipo,
        estado: doc.estado,
        ficheiro: raw,
        url,
        criadoEm: doc.criadoEm.toISOString(),
      };
    })
  );
}

export async function POST(request: NextRequest) {
  const auth = await requireSession("MEDICO");
  if (auth instanceof Response) return auth;

  const prof = await getProfissionalFromSession(auth.session);
  if (!prof) return Response.json({ error: "Perfil não encontrado" }, { status: 404 });

  const formData = await request.formData();
  const tipo = formData.get("tipo");
  const file = formData.get("file");

  if (!tipo || typeof tipo !== "string" || !allowedTipos.includes(tipo as TipoDocumento)) {
    return Response.json({ error: "Tipo de documento inválido" }, { status: 400 });
  }
  if (!file || !(file instanceof File)) {
    return Response.json({ error: "Ficheiro não fornecido" }, { status: 400 });
  }

  const arquivo = file as File;
  if (arquivo.size > 10 * 1024 * 1024) {
    return Response.json({ error: "Ficheiro demasiado grande. Máximo 10 MB." }, { status: 400 });
  }
  if (arquivo.size === 0) {
    return Response.json({ error: "Ficheiro vazio." }, { status: 400 });
  }

  const isCurriculo = tipo === "CURRICULO";
  const allowedMimes = isCurriculo ? ALLOWED_CURRICULO_MIMES : ALLOWED_DOC_MIMES;
  const allowedExts = isCurriculo ? ALLOWED_CURRICULO_EXTS : ALLOWED_DOC_EXTS;

  // Validate by magic bytes — client Content-Type is untrusted
  const buffer = Buffer.from(await arquivo.arrayBuffer());
  const magicCheck = validateFileMagicBytes(buffer, allowedMimes);
  if (!magicCheck.ok) {
    return Response.json({
      error: isCurriculo
        ? "Formato não suportado. Use PDF, DOC, DOCX, JPG ou PNG."
        : "Formato não suportado. Use PDF, JPG ou PNG.",
    }, { status: 400 });
  }

  const safeBasename = sanitizeFilename(arquivo.name, allowedExts);
  if (!safeBasename) {
    return Response.json({ error: "Extensão de ficheiro não permitida." }, { status: 400 });
  }

  const uploadsDir = privateDocumentPath("medicos", prof.id);
  await fs.mkdir(uploadsDir, { recursive: true });
  const filename = `${Date.now()}-${safeBasename}`;
  const filePath = path.join(uploadsDir, filename);
  await fs.writeFile(filePath, buffer);

  const relativePath = `/uploads/medicos/${prof.id}/${filename}`;

  const existing = await prisma.documento.findFirst({
    where: { profissionalId: prof.id, tipo },
  });

  const documento = existing
    ? await prisma.documento.update({
        where: { id: existing.id },
        data: { ficheiro: relativePath, estado: "PENDENTE" },
      })
    : await prisma.documento.create({
        data: {
          profissionalId: prof.id,
          tipo,
          ficheiro: relativePath,
          estado: "PENDENTE",
        },
      });

  // Move to EM_ANALISE when doc is uploaded (from PENDENTE or REJEITADO states)
  if (prof.estadoVerificacao === "PENDENTE" || prof.estadoVerificacao === "REJEITADO") {
    await prisma.profissional.update({
      where: { id: prof.id },
      data: { estadoVerificacao: "EM_ANALISE", rejeicaoMotivo: null },
    });
  }

  return Response.json({
    ok: true,
    documento: {
      id: documento.id,
      tipo: documento.tipo,
      estado: documento.estado,
      ficheiro: documento.ficheiro,
    },
  });
}
