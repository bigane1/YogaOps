export const dynamic = "force-dynamic";

import Link from "next/link";
import { SiteNav } from "@/components/site-nav";
import { listPublishedBlogPosts } from "@/lib/blog";
import { withImageCacheBust } from "@/lib/landing-content";
import { pageMetadata } from "@/lib/page-seo";
import { getSiteCopy } from "@/lib/site-copy";

export async function generateMetadata() {
  return pageMetadata("blog");
}

export default async function BlogPage() {
  const copy = await getSiteCopy();
  const posts = await listPublishedBlogPosts();

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-5xl px-5 py-10 md:px-8 md:py-14">
        <h1 className="section-title">{copy.pages.blogTitle}</h1>
        <p className="section-subtitle mt-3">{copy.pages.blogIntro}</p>

        <div className="mt-10 grid gap-5">
          {posts.length === 0 ? (
            <article className="offer-card text-[var(--muted)]">
              {copy.pages.blogEmpty}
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
                    {copy.pages.blogReadLabel}
                  </Link>
                </div>
              </article>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
