import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://kreiya.id"
  ).replace(/\/$/, "");
  const lastModified = new Date();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "daily", priority: 1 },
    { path: "/explore", changeFrequency: "daily", priority: 0.9 },
    { path: "/showcase", changeFrequency: "weekly", priority: 0.85 },
    { path: "/b2b", changeFrequency: "monthly", priority: 0.8 },
    { path: "/pro", changeFrequency: "monthly", priority: 0.75 },
    { path: "/ketentuan", changeFrequency: "monthly", priority: 0.6 },
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
