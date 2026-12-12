import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.AUTH_URL ?? "http://localhost:3000";
  return ["", "/products", "/tools", "/privacy", "/terms", "/shipping-policy", "/quiz", "/margin"].map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: new Date("2026-12-12"),
  }));
}
