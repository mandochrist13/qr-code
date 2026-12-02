import type { MetadataRoute } from "next";

/**
 * Les fiches restent publiques pour le scan des QR codes, mais aucune page
 * de la plateforme ne doit être explorée ni indexée : elles contiennent les
 * coordonnées professionnelles des collaborateurs.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        disallow: ["/admin", "/login", "/e/", "/contact/", "/api/"],
      },
    ],
  };
}
