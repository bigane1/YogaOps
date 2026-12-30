"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { restoreLegalRevision, updateLandingBlock } from "@/app/actions";
import { AdminDialog } from "@/components/admin-dialog";
import { RichText } from "@/lib/rich-text";
import { joinLegalSections, splitLegalSections, type LegalSection } from "@/lib/legal-sections";
import type { LegalRevision } from "@/lib/legal-history";

const fieldMd = "brand-field rounded-md px-3 py-2 text-sm";

type LegalEditorProps = {
  blockId: string;
  field: "cgvContent" | "cguContent" | "legalNoticeContent" | "privacyContent";
  kind: string;
  title: string;
  pageTitle: string;
  url: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
  seoKey: string;
  revisions: LegalRevision[];
};

function wrapSelection(value: string, start: number, end: number, before: string, after: string) {
  return `${value.slice(0, start)}${before}${value.slice(start, end) || "texte"}${after}${value.slice(end)}`;
}

export function LegalEditor({
  blockId,
  field,
  kind,
  title,
  pageTitle,
  url,
  content,
  seoTitle,
  seoDescription,
  seoKey,
  revisions,
}: LegalEditorProps) {
  const router = useRouter();
  const [sections, setSections] = useState<LegalSection[]>(() => splitLegalSections(content));
  const [heading, setHeading] = useState(pageTitle);
  const [metaTitle, setMetaTitle] = useState(seoTitle);
  const [metaDescription, setMetaDescription] = useState(seoDescription);
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const joined = useMemo(() => joinLegalSections(sections), [sections]);

  function updateSection(index: number, patch: Partial<LegalSection>) {
    setSections((current) => current.map((section, i) => (i === index ? { ...section, ...patch } : section)));
  }

  function moveSection(index: number, direction: -1 | 1) {
    setSections((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  function applyMarkup(index: number, before: string, after = "") {
    const textarea = document.getElementById(`${field}-${index}`) as HTMLTextAreaElement | null;
    const current = sections[index]?.body ?? "";
    const start = textarea?.selectionStart ?? current.length;
    const end = textarea?.selectionEnd ?? current.length;
    updateSection(index, { body: wrapSelection(current, start, end, before, after) });
  }

  async function save() {
    setLoading(true);
    setError(null);
    const formData = new FormData();
    formData.set("blockId", blockId);
    formData.set(field, joined);
    formData.set("legalTitle", heading);
    formData.set("seoKey", seoKey);
    formData.set("seoTitle", metaTitle);
    formData.set("seoDescription", metaDescription);
    formData.set("legalKind", kind);
    const result = await updateLandingBlock(formData);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessage(`Le texte « ${title} » a été enregistré. La page publique est à jour.`);
    router.refresh();
  }

  async function restore(id: string) {
    setLoading(true);
    const result = await restoreLegalRevision(id);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessage("La version précédente a été rétablie.");
    router.refresh();
  }

  return (
    <section className="mt-8 grid gap-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{title}</p>
      <p className="text-sm text-[var(--muted)]">
        Page publique :{" "}
        <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
          {url}
        </a>
        . Mise en forme : titres, paragraphes, listes, liens et gras.
      </p>
      <label className="grid gap-1 text-sm">
        Titre de la page
        <input value={heading} onChange={(e) => setHeading(e.target.value)} className={fieldMd} />
      </label>
      <label className="grid gap-1 text-sm">
        Titre de l&apos;onglet
        <input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} className={fieldMd} />
      </label>
      <label className="grid gap-1 text-sm">
        Description Google
        <textarea value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} rows={2} className={fieldMd} />
      </label>

      {sections.map((section, index) => (
        <div key={`${field}-${index}`} className="rounded-lg border border-[var(--border-soft)] p-3">
          <div className="mb-2 flex flex-wrap gap-2">
            <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => moveSection(index, -1)}>
              Monter
            </button>
            <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => moveSection(index, 1)}>
              Descendre
            </button>
            <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => applyMarkup(index, "## ", "")}>
              Titre
            </button>
            <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => applyMarkup(index, "**", "**")}>
              Gras
            </button>
            <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => applyMarkup(index, "- ", "")}>
              Liste
            </button>
            <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => applyMarkup(index, "[", "](/cgv)")}>
              Lien
            </button>
          </div>
          <input
            value={section.title}
            onChange={(e) => updateSection(index, { title: e.target.value })}
            placeholder="Titre de section"
            className={`${fieldMd} mb-2 w-full`}
          />
          <textarea
            id={`${field}-${index}`}
            value={section.body}
            onChange={(e) => updateSection(index, { body: e.target.value })}
            rows={8}
            className={`${fieldMd} w-full`}
          />
        </div>
      ))}

      <button
        type="button"
        className="brand-btn-secondary w-fit rounded-lg px-4 py-2 text-sm"
        onClick={() => setSections((current) => [...current, { title: "Nouvelle section", body: "" }])}
      >
        Ajouter une section
      </button>

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={loading} onClick={save} className="brand-btn rounded-lg px-4 py-2 text-sm disabled:opacity-50">
          Enregistrer
        </button>
        <button type="button" onClick={() => setPreview((value) => !value)} className="brand-btn-secondary rounded-lg px-4 py-2 text-sm">
          {preview ? "Masquer l'aperçu" : "Aperçu"}
        </button>
        <a href={url} target="_blank" rel="noreferrer" className="brand-btn-secondary rounded-lg px-4 py-2 text-sm">
          Voir la page publique
        </a>
      </div>

      {preview ? (
        <div className="brand-card rounded-xl p-4 text-sm">
          <p className="text-2xl font-semibold" style={{ color: "var(--brand)" }}>
            {heading}
          </p>
          <div className="mt-4">
            <RichText content={joined} className="whitespace-pre-line text-sm leading-relaxed opacity-90" />
          </div>
        </div>
      ) : null}

      {revisions.length > 0 ? (
        <div className="mt-2">
          <p className="text-sm font-medium">Historique</p>
          <ul className="mt-2 space-y-2 text-sm">
            {revisions.map((revision) => (
              <li key={revision.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-soft)] px-3 py-2">
                <span>{new Date(revision.createdAt).toLocaleString("fr-FR")}</span>
                <button type="button" className="underline underline-offset-2" onClick={() => restore(revision.id)}>
                  Revenir à cette version
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {message ? (
        <AdminDialog title="Enregistrement réussi" variant="success" onClose={() => setMessage(null)}>
          <p>{message}</p>
        </AdminDialog>
      ) : null}
      {error ? (
        <AdminDialog title="Erreur" variant="error" onClose={() => setError(null)}>
          <p>{error}</p>
        </AdminDialog>
      ) : null}
    </section>
  );
}
