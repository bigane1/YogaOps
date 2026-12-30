"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateSiteCopy } from "@/app/actions";
import { AdminDialog } from "@/components/admin-dialog";
import type { SiteCopy } from "@/lib/site-copy-defaults";

const fieldMd = "brand-field rounded-md px-3 py-2 text-sm";

export type PageCopyField = {
  key: string;
  label: string;
  rows?: number;
};

type Props = {
  copy: SiteCopy;
  title: string;
  previewUrl: string;
  seoKey?: string;
  pageFields?: PageCopyField[];
  altFields?: PageCopyField[];
};

export function PageCopyEditor({ copy, title, previewUrl, seoKey, pageFields = [], altFields = [] }: Props) {
  const router = useRouter();
  const [pages, setPages] = useState(copy.pages);
  const [alts, setAlts] = useState(copy.alts);
  const [seoTitle, setSeoTitle] = useState(seoKey ? copy.seo[seoKey]?.title ?? "" : "");
  const [seoDescription, setSeoDescription] = useState(seoKey ? copy.seo[seoKey]?.description ?? "" : "");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const pagePatch: Record<string, string> = {};
    for (const field of pageFields) pagePatch[field.key] = pages[field.key] ?? "";
    const altPatch: Record<string, string> = {};
    for (const field of altFields) altPatch[field.key] = alts[field.key] ?? "";
    const result = await updateSiteCopy({
      pages: pagePatch,
      alts: altPatch,
      seo: seoKey ? { [seoKey]: { title: seoTitle, description: seoDescription } } : undefined,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessage(`« ${title} » a été enregistré. La page publique est à jour.`);
    router.refresh();
  }

  return (
    <div className="mt-8 grid gap-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{title}</p>
      {seoKey ? (
        <>
          <label className="grid gap-1 text-sm">
            Titre de l&apos;onglet
            <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={fieldMd} />
          </label>
          <label className="grid gap-1 text-sm">
            Description Google
            <textarea
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              rows={2}
              className={fieldMd}
            />
          </label>
        </>
      ) : null}
      {pageFields.map((field) => (
        <label key={field.key} className="grid gap-1 text-sm">
          {field.label}
          {field.rows ? (
            <textarea
              value={pages[field.key] ?? ""}
              onChange={(e) => setPages((current) => ({ ...current, [field.key]: e.target.value }))}
              rows={field.rows}
              className={fieldMd}
            />
          ) : (
            <input
              value={pages[field.key] ?? ""}
              onChange={(e) => setPages((current) => ({ ...current, [field.key]: e.target.value }))}
              className={fieldMd}
            />
          )}
        </label>
      ))}
      {altFields.map((field) => (
        <label key={field.key} className="grid gap-1 text-sm">
          {field.label}
          <input
            value={alts[field.key] ?? ""}
            onChange={(e) => setAlts((current) => ({ ...current, [field.key]: e.target.value }))}
            className={fieldMd}
          />
        </label>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={save} className="brand-btn w-fit rounded-lg px-4 py-2 text-sm">
          Enregistrer
        </button>
        <a href={previewUrl} target="_blank" rel="noreferrer" className="brand-btn-secondary rounded-lg px-4 py-2 text-sm">
          Aperçu de la page publique
        </a>
      </div>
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
    </div>
  );
}
