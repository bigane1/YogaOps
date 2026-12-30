import { SiteNav } from "@/components/site-nav";
import { RichText } from "@/lib/rich-text";

/** Page de texte juridique : le contenu vient de l'admin (Textes légaux). */
export function LegalPage({ title, content }: { title: string; content: string }) {
  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-4xl px-6 py-10">
        <section className="brand-card rounded-xl p-6">
          <h1 className="text-3xl font-semibold" style={{ color: "var(--brand)" }}>
            {title}
          </h1>
          <RichText content={content} className="mt-4 whitespace-pre-line text-sm leading-relaxed opacity-90" />
        </section>
      </main>
    </div>
  );
}
