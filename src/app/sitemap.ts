import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_BASE_URL ?? "https://medfreela.ao";
  return ["/", "/oportunidades", "/registar", "/registar/profissional", "/registar/clinica", "/registar/consultorio", "/legal/termos", "/legal/privacidade"]
    .map((path) => ({ url: new URL(path, base).toString() }));
}
