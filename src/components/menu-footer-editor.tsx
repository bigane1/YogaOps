"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateSiteCopy } from "@/app/actions";
import { AdminDialog } from "@/components/admin-dialog";
import type { SiteCopy } from "@/lib/site-copy-defaults";

const fieldMd = "brand-field rounded-md px-3 py-2 text-sm";

const SEO_LABELS: Record<string, string> = {
  accueil: "Accueil",
  cours: "Cours",
  reserver: "Réserver une séance",
  ateliers: "Ateliers",
  entreprise: "Entreprise",
  apropos: "À propos",
  blog: "Blog",
  contact: "Contact",
  tarifs: "Tarifs et conditions",
  cartes: "Cartes de crédits",
  connexion: "Connexion",
  inscription: "Créer un compte",
  compte: "Mon compte",
  cgv: "CGV",
  cgu: "CGU",
  mentions: "Mentions légales",
  privacy: "Politique de confidentialité",
};

const NAV_LABELS: Record<string, string> = {
  cours: "Cours",
  ateliers: "Ateliers",
  entreprise: "Entreprise",
  apropos: "À propos",
  blog: "Blog",
  connexion: "Connexion",
  menu: "Menu",
  fermer: "Fermer",
  brandName: "Nom du site",
};

const FOOTER_LABELS: Record<string, string> = {
  compte: "Mon compte",
  cours: "Cours",
  cartes: "Cartes de crédits",
  tarifs: "Tarifs et conditions",
  apropos: "Qui suis-je ?",
  blog: "Blog",
  contact: "Contact",
  mentions: "Mentions légales",
  cgv: "CGV",
  cgu: "CGU",
  privacy: "Politique de confidentialité",
};

export function MenuFooterEditor({ copy }: { copy: SiteCopy }) {
  const router = useRouter();
  const [nav, setNav] = useState(copy.nav);
  const [footer, setFooter] = useState(copy.footer);
  const [seo, setSeo] = useState(copy.seo);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const result = await updateSiteCopy({ nav, footer, seo });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessage("Le menu, le pied de page et les descriptions SEO ont été enregistrés.");
    router.refresh();
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Menu</p>
        {Object.entries(nav).map(([key, value]) => (
          <label key={key} className="grid gap-1 text-sm">
            {NAV_LABELS[key] ?? key}
            <input
              value={value}
              onChange={(e) => setNav((current) => ({ ...current, [key]: e.target.value }))}
              className={fieldMd}
            />
          </label>
        ))}
      </div>
      <div className="grid gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Pied de page</p>
        {Object.entries(footer).map(([key, value]) => (
          <label key={key} className="grid gap-1 text-sm">
            {FOOTER_LABELS[key] ?? key}
            <input
              value={value}
              onChange={(e) => setFooter((current) => ({ ...current, [key]: e.target.value }))}
              className={fieldMd}
            />
          </label>
        ))}
      </div>
      <div className="grid gap-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">SEO</p>
        {Object.keys(SEO_LABELS).map((key) => (
          <div key={key} className="grid gap-2 rounded-lg border border-[var(--border-soft)] p-3">
            <p className="text-sm font-medium">{SEO_LABELS[key]}</p>
            <input
              value={seo[key]?.title ?? ""}
              onChange={(e) =>
                setSeo((current) => ({
                  ...current,
                  [key]: { title: e.target.value, description: current[key]?.description ?? "" },
                }))
              }
              className={fieldMd}
            />
            <textarea
              value={seo[key]?.description ?? ""}
              onChange={(e) =>
                setSeo((current) => ({
                  ...current,
                  [key]: { title: current[key]?.title ?? "", description: e.target.value },
                }))
              }
              rows={2}
              className={fieldMd}
            />
          </div>
        ))}
      </div>
      <button type="button" onClick={save} className="brand-btn w-fit rounded-lg px-4 py-2 text-sm">
        Enregistrer
      </button>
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
