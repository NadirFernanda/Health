import path from "path";

// Verification documents must never be written below public/ or served by Nginx.
export function privateDocumentPath(kind: "medicos" | "clinicas", ownerId: string, filename?: string) {
  return path.join(process.cwd(), "private", "uploads", kind, ownerId, filename ?? "");
}
