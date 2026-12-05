import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/oportunidades", "/registar"], disallow: ["/admin", "/api", "/clinica", "/consultorio", "/medico"] },
    sitemap: `${process.env.NEXT_PUBLIC_BASE_URL ?? "https://medfreela.ao"}/sitemap.xml`,
  };
}
