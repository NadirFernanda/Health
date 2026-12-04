import { NextRequest } from "next/server";
import fs from "fs/promises";
import path from "path";
import { privateDocumentPath } from "@/lib/private-files";
import { prisma } from "@/lib/db";
import { getAuthSession, requireAdminAccess } from "@/lib/api-auth";

const MIME: Record<string, string> = {
  ".pdf":  "application/pdf",
  ".jpg":  "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png":  "image/png",
  ".webp": "image/webp",
  ".doc":  "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: parts } = await params;

  // Prevent directory traversal
  if (!parts || parts.some((p) => p.includes("..") || p === "" || p.includes("\0"))) {
    return new Response("Forbidden", { status: 403 });
  }

  // Expected: medicos/{profId}/{filename}  OR  clinicas/{clinicaId}/{filename}
  if (parts.length !== 3 || !["medicos", "clinicas"].includes(parts[0])) {
    return new Response("Not Found", { status: 404 });
  }

  const [tipo, ownerId, filename] = parts;

  if (tipo === "clinicas") {
    const session = await getAuthSession();
    if (!session) return new Response("Não autorizado", { status: 401 });

    if (session.role === "CLINICA") {
      const clinica = await prisma.clinica.findUnique({ where: { userId: session.id }, select: { id: true } });
      if (clinica?.id !== ownerId) return new Response("Proibido", { status: 403 });
    } else if (session.role === "ADMIN") {
      const admin = await requireAdminAccess("profissionais", "read");
      if (admin instanceof Response) return admin;
    } else {
      return new Response("Proibido", { status: 403 });
    }

    const filePath = privateDocumentPath("clinicas", ownerId, filename);
    try {
      const buffer = await fs.readFile(filePath);
      const ext = path.extname(filename).toLowerCase();
      const mime = MIME[ext] ?? "application/octet-stream";
      return new Response(buffer, {
        headers: {
          "Content-Type": mime,
          "Content-Disposition": `inline; filename="${filename}"`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch {
      return new Response("Ficheiro não encontrado", { status: 404 });
    }
  }

  const profId = ownerId;

  // Look up in DB to determine visibility
  const doc = await prisma.documento.findFirst({
    where: { profissionalId: profId, ficheiro: `/uploads/medicos/${profId}/${filename}` },
    select: { tipo: true },
  });

  const isPublic = doc?.tipo === "CURRICULO";
  if (!doc) return new Response("Ficheiro não encontrado", { status: 404 });

  if (!isPublic) {
    const session = await getAuthSession();
    if (!session) return new Response("Não autorizado", { status: 401 });

    if (session.role === "MEDICO") {
      const prof = await prisma.profissional.findUnique({
        where: { userId: session.id },
        select: { id: true },
      });
      if (prof?.id !== profId) return new Response("Proibido", { status: 403 });
    } else if (session.role === "ADMIN") {
      const admin = await requireAdminAccess("profissionais", "read");
      if (admin instanceof Response) return admin;
    } else {
      return new Response("Proibido", { status: 403 });
    }
  }

  const filePath = privateDocumentPath("medicos", profId, filename);

  try {
    const buffer = await fs.readFile(filePath);
    const ext   = path.extname(filename).toLowerCase();
    const mime  = MIME[ext] ?? "application/octet-stream";

    return new Response(buffer, {
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": isPublic ? "public, max-age=3600" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Ficheiro não encontrado", { status: 404 });
  }
}
