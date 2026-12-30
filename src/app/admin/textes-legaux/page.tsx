export const dynamic = "force-dynamic";

import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { LegalEditor } from "@/components/legal-editor";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";
import { listLegalRevisions } from "@/lib/legal-history";
import { getSiteCopy } from "@/lib/site-copy";

const LEGAL_TEXTS = [
  {
    blockId: "legalCgv",
    kind: "cgv",
    field: "cgvContent" as const,
    title: "Conditions Générales de Vente (CGV)",
    url: "/cgv",
    seoKey: "cgv",
    titleKey: "cgvTitle" as const,
  },
  {
    blockId: "legalCgu",
    kind: "cgu",
    field: "cguContent" as const,
    title: "Conditions Générales d’Utilisation (CGU)",
    url: "/cgu",
    seoKey: "cgu",
    titleKey: "cguTitle" as const,
  },
  {
    blockId: "legalMentions",
    kind: "mentions",
    field: "legalNoticeContent" as const,
    title: "Mentions légales",
    url: "/mentions-legales",
    seoKey: "mentions",
    titleKey: "mentionsTitle" as const,
  },
  {
    blockId: "legalPrivacy",
    kind: "privacy",
    field: "privacyContent" as const,
    title: "Politique de confidentialité",
    url: "/politique-de-confidentialite",
    seoKey: "privacy",
    titleKey: "privacyTitle" as const,
  },
];

export default async function AdminTextesLegauxPage() {
  await ensureSeedData();
  const isLogged = await isAdminLoggedIn();
  const landing = isLogged ? await getLandingContent() : null;
  const copy = isLogged ? await getSiteCopy() : null;
  const revisions = isLogged
    ? {
        cgv: await listLegalRevisions("cgv"),
        cgu: await listLegalRevisions("cgu"),
        mentions: await listLegalRevisions("mentions"),
        privacy: await listLegalRevisions("privacy"),
      }
    : null;

  return (
    <AdminPageFrame
      title="Textes légaux"
      intro="CGV, CGU, mentions légales et politique de confidentialité. Les sections peuvent être réordonnées, mises en forme et rétablies depuis l'historique."
    >
      {landing && copy && revisions ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          {LEGAL_TEXTS.map((text) => (
            <LegalEditor
              key={`${text.kind}-${landing.updatedAt ?? ""}`}
              blockId={text.blockId}
              field={text.field}
              kind={text.kind}
              title={text.title}
              pageTitle={copy.legal[text.titleKey]}
              url={text.url}
              content={landing[text.field]}
              seoTitle={copy.seo[text.seoKey]?.title ?? ""}
              seoDescription={copy.seo[text.seoKey]?.description ?? ""}
              seoKey={text.seoKey}
              revisions={revisions[text.kind as keyof typeof revisions]}
            />
          ))}
        </section>
      ) : null}
    </AdminPageFrame>
  );
}
