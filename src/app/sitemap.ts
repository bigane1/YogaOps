import type { MetadataRoute } from "next";
import { listPublishedBlogPosts } from "@/lib/blog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://yogaops.fr";
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/a-propos-de-moi`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/contact`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/cours`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/reserver-une-seance`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/tarifs`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/entreprise`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/blog`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/accueil`, changeFrequency: "weekly", priority: 1 },
    {
      url: `${baseUrl}/yoga-femme-carrieres-sous-poissy`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    { url: `${baseUrl}/ateliers`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/compte`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/compte/cartes`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/cgv`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/cgu`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/mentions-legales`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/politique-de-confidentialite`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const posts = await listPublishedBlogPosts();
  const blogPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticPages, ...blogPages];
}
