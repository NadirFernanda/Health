import { readdir, mkdir, rename, rmdir, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
let moved = 0;

async function moveDirectory(source, target) {
  let entries;
  try {
    entries = await readdir(source, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }

  await mkdir(target, { recursive: true, mode: 0o700 });
  for (const entry of entries) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) {
      await moveDirectory(from, to);
    } else if (entry.isFile()) {
      try {
        await stat(to);
        throw new Error(`O destino já existe; migração interrompida: ${to}`);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      await rename(from, to);
      moved++;
    } else {
      throw new Error(`Entrada inesperada em uploads: ${from}`);
    }
  }
  await rmdir(source);
}

for (const kind of ["medicos", "clinicas"]) {
  await moveDirectory(
    path.join(root, "public", "uploads", kind),
    path.join(root, "private", "uploads", kind),
  );
}
console.log(`Documentos migrados para pasta privada: ${moved}`);
