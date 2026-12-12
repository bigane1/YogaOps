const REFUND_MESSAGES: Record<string, { ok: boolean; text: string }> = {
  ok: { ok: true, text: "Remboursement Stripe effectué (montant intégral, sans frais retenus). La cliente a reçu un e-mail." },
  withdrawal_ok: {
    ok: true,
    text: "Rétractation remboursée : prix de la carte moins les crédits déjà utilisés (au prorata). La cliente a reçu un e-mail.",
  },
  full_ok: { ok: true, text: "Remboursement intégral effectué. La cliente a reçu un e-mail." },
  not_found: { ok: false, text: "Élément introuvable." },
  already_refunded: { ok: false, text: "Cet élément a déjà été remboursé." },
  no_payment: {
    ok: false,
    text: "Aucun paiement Stripe n’est associé (paiement antérieur ou obtenu sans paiement) : remboursement impossible depuis ici.",
  },
  credit_used: {
    ok: false,
    text: "Le crédit créé à l’annulation a déjà été utilisé : remboursement automatique impossible.",
  },
  withdrawal_expired: { ok: false, text: "Le délai de rétractation de 14 jours est dépassé." },
  nothing_to_refund: {
    ok: false,
    text: "Rien à rembourser : les crédits déjà utilisés couvrent le prix de la carte.",
  },
  stripe_error: {
    ok: false,
    text: "Stripe a refusé le remboursement. Vérifiez le paiement dans le tableau de bord Stripe.",
  },
};

export function RefundNotice({ code }: { code?: string }) {
  if (!code) return null;
  const message = REFUND_MESSAGES[code];
  if (!message) return null;
  return message.ok ? (
    <p role="status" className="brand-badge-ok mt-4 rounded-lg px-3 py-2 text-sm">
      {message.text}
    </p>
  ) : (
    <p role="alert" className="brand-alert mt-4 rounded-lg p-3 text-sm">
      {message.text}
    </p>
  );
}
