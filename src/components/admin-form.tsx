"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent, type ReactNode } from "react";
import type { AdminResult } from "@/lib/admin-result";

const NOTICE_EVENT = "yogaops-admin-notice";

type Notice = { ok: boolean; text: string; id: number };

function announce(notice: Notice) {
  window.dispatchEvent(new CustomEvent<Notice>(NOTICE_EVENT, { detail: notice }));
}

/**
 * Message visible en haut de l'écran après un enregistrement.
 * Monté une seule fois dans la navigation admin : il survit au rechargement de la liste
 * (par exemple après une suppression, quand le formulaire disparaît).
 */
export function AdminToaster() {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    const onNotice = (event: Event) => setNotice((event as CustomEvent<Notice>).detail);
    window.addEventListener(NOTICE_EVENT, onNotice);
    return () => window.removeEventListener(NOTICE_EVENT, onNotice);
  }, []);

  useEffect(() => {
    if (!notice?.ok) return;
    const timer = window.setTimeout(() => setNotice(null), 7000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (!notice) return null;
  return (
    <div
      key={notice.id}
      role={notice.ok ? "status" : "alert"}
      className={`fixed left-1/2 top-4 z-[300] flex w-[min(92vw,34rem)] -translate-x-1/2 items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
        notice.ok
          ? "border-green-300 bg-green-50 text-green-900"
          : "border-red-300 bg-red-50 text-red-800"
      }`}
    >
      <span>{notice.text}</span>
      <button type="button" onClick={() => setNotice(null)} className="shrink-0 text-xs underline">
        Fermer
      </button>
    </div>
  );
}

type AdminFormProps = {
  action: (formData: FormData) => Promise<AdminResult>;
  children: ReactNode;
  className?: string;
  /** Vide le formulaire après un enregistrement réussi (formulaires de création). */
  resetOnSuccess?: boolean;
  /** Demande une confirmation avant d'envoyer (suppression). */
  confirmMessage?: string;
};

/**
 * Formulaire d'administration : après chaque enregistrement, un message bien visible
 * (« Modification enregistrée » ou la cause de l'erreur) s'affiche en haut de l'écran.
 */
export function AdminForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  confirmMessage,
}: AdminFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    const formData = new FormData(form);
    startTransition(async () => {
      let result: AdminResult;
      try {
        result = await action(formData);
      } catch {
        result = { ok: false, error: "Une erreur inattendue s'est produite. Réessayez." };
      }
      announce({
        ok: result.ok,
        text: result.ok ? result.message : result.error,
        id: Date.now(),
      });
      if (result.ok) {
        if (resetOnSuccess) form.reset();
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className={className} aria-busy={pending}>
      {children}
    </form>
  );
}
