export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { ScrollReveal } from "@/components/scroll-reveal";
import { ScrollStagger } from "@/components/scroll-stagger";
import { SiteNav } from "@/components/site-nav";
import { listPublishedBlogPosts } from "@/lib/blog";
import { withImageCacheBust } from "@/lib/landing-content";

export const metadata: Metadata = {
  title: "Blog yoga: stress, charge mentale | YogaOps",
  description:
    "Conseils pratiques pour ralentir, respirer et prendre soin de soi au quotidien.",
};

export default async function BlogPage() {
  const posts = await listPublishedBlogPosts();

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-5xl px-5 py-10 md:px-8 md:py-14">
        <ScrollReveal onceKey="blog-intro">
          <h1 className="section-title">Blog YogaOps</h1>
          <p className="section-subtitle mt-3">
            Des conseils simples pour mieux vivre ses journées de travail
          </p>
        </ScrollReveal>

        <ScrollStagger onceKey="blog-articles" className="mt-10 grid gap-5">
          {posts.length === 0 ? (
            <article className="offer-card text-[var(--muted)]">
              Aucun article publie pour le moment.
            </article>
          ) : (
            posts.map((post) => {
              const coverSrc = post.coverImage
                ? withImageCacheBust(post.coverImage, post.updatedAt)
                : "";
              return (
              <article key={post.id} className="offer-card overflow-hidden p-0">
                {coverSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverSrc}
                    alt={post.title}
                    className="h-48 w-full object-cover"
                    loading="lazy"
                  />
                ) : null}
                <div className="p-6">
                  <h2 className="font-display text-xl font-medium">
                    <Link href={`/blog/${post.slug}`} className="hover:underline">
                      {post.title}
                    </Link>
                  </h2>
                  <p className="mt-2 text-sm text-[var(--muted)]">{post.excerpt}</p>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="brand-btn-secondary brand-btn-sm mt-4 inline-flex rounded-lg px-3 py-1.5"
                  >
                    Lire l&apos;article
                  </Link>
                </div>
              </article>
              );
            })
          )}
        </ScrollStagger>
      </main>
    </div>
  );
}
