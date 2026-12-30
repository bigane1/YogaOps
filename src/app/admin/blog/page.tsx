export const dynamic = "force-dynamic";

import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { BlogPostForm } from "@/components/blog-post-form";
import { PageCopyEditor } from "@/components/page-copy-editor";
import { listAdminBlogPosts } from "@/lib/blog";
import { ensureSeedData } from "@/lib/db";
import { getSiteCopy } from "@/lib/site-copy";

export default async function AdminBlogPage() {
  await ensureSeedData();
  const isLogged = await isAdminLoggedIn();
  const blogPosts = isLogged ? await listAdminBlogPosts() : [];
  const copy = isLogged ? await getSiteCopy() : null;

  return (
    <AdminPageFrame title="Blog" intro="Articles du blog : couverture, texte et illustrations.">
      {copy ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <PageCopyEditor
            copy={copy}
            title="Textes de la page Blog"
            previewUrl="/blog"
            seoKey="blog"
            pageFields={[
              { key: "blogTitle", label: "Titre de la page" },
              { key: "blogIntro", label: "Introduction", rows: 2 },
              { key: "blogEmpty", label: "Texte si aucun article" },
              { key: "blogReadLabel", label: "Bouton Lire l'article" },
              { key: "blogBackLabel", label: "Bouton Retour au blog" },
            ]}
          />
        </section>
      ) : null}
      <section className="brand-card mt-8 rounded-xl p-6">
        <div className="mt-1">
          <BlogPostForm mode="create" />
        </div>
        <ul className="mt-6 space-y-4 text-sm">
          {blogPosts.map((post) => (
            <li key={post.id} className="brand-list-item p-3">
              <BlogPostForm mode="edit" post={post} />
            </li>
          ))}
        </ul>
      </section>
    </AdminPageFrame>
  );
}
