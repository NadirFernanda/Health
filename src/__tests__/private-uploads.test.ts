import { describe, expect, it } from "vitest";
import { mkdtemp, mkdir, readFile, writeFile, rm, access } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

const migration = path.resolve(process.cwd(), "scripts/migrate-private-uploads.mjs");

describe("private upload migration", () => {
  it("moves verification documents, keeps photos public, and can run twice", async () => {
    const fixture = await mkdtemp(path.join(os.tmpdir(), "medfreela-uploads-"));
    try {
      const medico = path.join(fixture, "public", "uploads", "medicos", "profile-1");
      const clinica = path.join(fixture, "public", "uploads", "clinicas", "clinic-1");
      const photo = path.join(fixture, "public", "uploads", "fotos", "medicos", "profile-1");
      await Promise.all([medico, clinica, photo].map((dir) => mkdir(dir, { recursive: true })));
      await writeFile(path.join(medico, "cedula.pdf"), "private-medico");
      await writeFile(path.join(clinica, "alvara.pdf"), "private-clinica");
      await writeFile(path.join(photo, "avatar.webp"), "public-photo");

      for (let run = 0; run < 2; run++) {
        const result = spawnSync(process.execPath, [migration], { cwd: fixture, encoding: "utf8" });
        expect(result.status, result.stderr).toBe(0);
      }

      expect(await readFile(path.join(fixture, "private", "uploads", "medicos", "profile-1", "cedula.pdf"), "utf8"))
        .toBe("private-medico");
      expect(await readFile(path.join(fixture, "private", "uploads", "clinicas", "clinic-1", "alvara.pdf"), "utf8"))
        .toBe("private-clinica");
      expect(await readFile(path.join(photo, "avatar.webp"), "utf8")).toBe("public-photo");
      await expect(access(medico)).rejects.toMatchObject({ code: "ENOENT" });
      await expect(access(clinica)).rejects.toMatchObject({ code: "ENOENT" });
    } finally {
      await rm(fixture, { recursive: true, force: true });
    }
  });
});
