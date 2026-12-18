import nodemailer from "nodemailer";
import { cancelWindowHours, formatDateShortFr } from "@/lib/booking-policy";
import { marketingUnsubscribeUrl, memberAllowsPromotion } from "@/lib/marketing";

/** Justificatif de paiement joint à l'e-mail de confirmation (reçu). */
export type PaymentReceiptInfo = {
  /** Ce qui a été payé (ex. « Cours collectif du mardi » ou « Carte 8 séances »). */
  label: string;
  amountEur: number;
  paidAt: Date;
  /** Référence interne (réservation, session Stripe…). */
  reference: string;
  /** Reçu ou facture hébergé par Stripe, si disponible. */
  receiptUrl?: string | null;
};

type ConfirmationMailInput = {
  bookingId: string;
  customerName: string;
  customerEmail: string;
  courseTitle: string;
  startsAt: Date;
  zoomLink?: string | null;
  priceEur: number;
  /** Type du cours, pour rappeler le délai d'annulation (24 h / 48 h). */
  courseType?: string;
  /** Présent uniquement si la séance a été payée à l'unité : le reçu est ajouté au mail. */
  payment?: PaymentReceiptInfo;
};

type ContactMailInput = {
  fullName: string;
  email: string;
  message: string;
};

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? "587");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function formatEuro(amount: number): string {
  return `${amount.toLocaleString("fr-FR", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })} €`;
}

function formatDateTimeFr(date: Date): string {
  return date.toLocaleString("fr-FR", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/Paris",
  });
}

function receiptLines(payment: PaymentReceiptInfo): string[] {
  return [
    "Reçu de paiement",
    `Désignation : ${payment.label}`,
    `Montant payé : ${formatEuro(payment.amountEur)} TTC`,
    `Date du paiement : ${formatDateTimeFr(payment.paidAt)}`,
    `Référence : ${payment.reference}`,
    ...(payment.receiptUrl ? [`Reçu Stripe : ${payment.receiptUrl}`] : []),
    "TVA non applicable, article 293 B du CGI.",
  ];
}

export async function sendBookingConfirmationEmail(
  input: ConfirmationMailInput,
): Promise<void> {
  const transporter = getTransporter();
  if (!transporter) return;

  const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;
  const adminEmail = process.env.ADMIN_EMAIL;

  const dateLabel = formatDateTimeFr(input.startsAt);
  const cancelHours = input.courseType
    ? cancelWindowHours({ type: input.courseType })
    : null;

  const text = [
    `Bonjour ${input.customerName},`,
    "",
    "Votre réservation YogaOps est confirmée.",
    `Cours : ${input.courseTitle}`,
    `Date : ${dateLabel}`,
    input.payment ? `Tarif : ${formatEuro(input.priceEur)}` : "Payée avec un crédit (1 crédit = 1 séance).",
    `Référence : ${input.bookingId}`,
    "",
    input.zoomLink
      ? `Lien Zoom : ${input.zoomLink}`
      : "Lien Zoom : vous le recevrez prochainement.",
    ...(cancelHours
      ? [
          "",
          `Annulation possible depuis « Mon compte » jusqu'à ${cancelHours} h avant le début. Passé ce délai, la séance est due.`,
        ]
      : []),
    ...(input.payment ? ["", ...receiptLines(input.payment)] : []),
    "",
    "Merci et à bientôt,",
    "YogaOps",
  ].join("\n");

  await transporter.sendMail({
    from,
    to: input.customerEmail,
    cc: adminEmail || undefined,
    subject: input.payment
      ? "YogaOps - Confirmation de réservation et reçu de paiement"
      : "YogaOps - Confirmation de réservation",
    text,
  });
}

/** Ce qui a été fait du crédit lors d'une annulation. */
export type CancellationCreditInfo =
  | { kind: "recredited"; expiresAt: Date; viaNewCredit: boolean }
  | { kind: "unit_credit"; expiresAt: Date; creditLabel: string }
  | { kind: "none" };

export type BookingCancellationMailInput = {
  bookingId: string;
  customerName: string;
  customerEmail: string;
  courseTitle: string;
  startsAt: Date;
  /** Qui a annulé : la cliente depuis son compte, ou la professeure depuis le backoffice. */
  cancelledBy: "client" | "admin";
  /** Sort du crédit (recrédit sur la carte, crédit créé, ou rien). */
  credit?: CancellationCreditInfo;
};

function cancellationClientLines(input: BookingCancellationMailInput): string[] {
  const credit = input.credit;
  const lines: string[] = [];

  if (credit?.kind === "recredited") {
    lines.push(
      "Votre séance a été recréditée. Vous pouvez la réserver sur un autre cours.",
      credit.viaNewCredit
        ? `Votre carte ayant expiré, un crédit valable jusqu'au ${formatDateShortFr(credit.expiresAt)} a été ajouté à votre compte (« Mes crédits »).`
        : `Le crédit a été remis sur votre carte, avec sa date de validité d'origine (${formatDateShortFr(credit.expiresAt)}).`,
    );
  } else if (credit?.kind === "unit_credit") {
    lines.push(
      "Votre séance a été recréditée. Vous pouvez la réserver sur un autre cours.",
      `Aucun remboursement n'est effectué : un crédit (${credit.creditLabel}) a été ajouté à votre compte, dans « Mes crédits ». Il est valable jusqu'au ${formatDateShortFr(credit.expiresAt)}, non remboursable, non cessible, et perdu à expiration.`,
    );
  } else {
    lines.push("Le créneau est libéré. Vous pouvez réserver une autre séance à tout moment sur le site.");
  }

  if (input.cancelledBy === "admin" && credit && credit.kind !== "none") {
    lines.push(
      "",
      "Vous pouvez aussi demander un report à une autre date. Si aucun report ne vous convient, répondez à ce mail : la séance vous sera remboursée en totalité.",
    );
  }
  return lines;
}

/**
 * Prévient la cliente ET la professeure qu'une réservation confirmée a été annulée.
 * Ne lève jamais d'erreur : un problème d'envoi ne doit pas bloquer l'annulation.
 */
export async function sendBookingCancellationEmails(
  input: BookingCancellationMailInput,
): Promise<void> {
  try {
    const transporter = getTransporter();
    if (!transporter) return;

    const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;
    const adminEmail = process.env.ADMIN_EMAIL ?? process.env.SMTP_USER;

    const dateLabel = formatDateTimeFr(input.startsAt);

    const clientText = [
      `Bonjour ${input.customerName},`,
      "",
      input.cancelledBy === "client"
        ? "Votre réservation YogaOps a bien été annulée."
        : "Votre réservation YogaOps a été annulée par YogaOps.",
      `Cours : ${input.courseTitle}`,
      `Date : ${dateLabel}`,
      `Référence : ${input.bookingId}`,
      "",
      ...cancellationClientLines(input),
      "",
      "À bientôt,",
      "YogaOps",
    ].join("\n");

    // Chaque envoi est isolé : si l'adresse de la cliente est refusée, la prof est quand même prévenue.
    try {
      await transporter.sendMail({
        from,
        to: input.customerEmail,
        subject: "YogaOps - Annulation de réservation",
        text: clientText,
      });
    } catch (error) {
      console.error("Mail d'annulation à la cliente impossible :", error);
    }

    if (!adminEmail) return;

    const creditSummary =
      input.credit?.kind === "recredited"
        ? "Le crédit a été remis à la cliente."
        : input.credit?.kind === "unit_credit"
          ? `Un crédit (${input.credit.creditLabel}) a été créé pour la cliente, valable jusqu'au ${formatDateShortFr(input.credit.expiresAt)}.`
          : "Aucun crédit n'a été créé.";

    const adminText = [
      input.cancelledBy === "client"
        ? "Une cliente a annulé sa réservation."
        : "Une réservation a été annulée depuis le backoffice.",
      "",
      `Cliente : ${input.customerName} (${input.customerEmail})`,
      `Cours : ${input.courseTitle}`,
      `Date : ${dateLabel}`,
      `Référence : ${input.bookingId}`,
      "",
      "Le créneau a été libéré.",
      creditSummary,
    ].join("\n");

    await transporter.sendMail({
      from,
      to: adminEmail,
      replyTo: input.customerEmail,
      subject: `YogaOps - Annulation : ${input.customerName} (${input.courseTitle})`,
      text: adminText,
    });
  } catch (error) {
    console.error("Envoi du mail d'annulation impossible :", error);
  }
}

export type CreditPackPurchaseMailInput = {
  customerName: string;
  customerEmail: string;
  packName: string;
  creditCount: number;
  eligibilityLabel: string;
  expiresAt: Date;
  payment?: PaymentReceiptInfo;
};

/** Confirmation d'achat d'une carte + reçu de paiement. Ne lève jamais d'erreur. */
export async function sendCreditPackPurchaseEmail(
  input: CreditPackPurchaseMailInput,
): Promise<void> {
  try {
    const transporter = getTransporter();
    if (!transporter) return;
    const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;
    const adminEmail = process.env.ADMIN_EMAIL;

    const text = [
      `Bonjour ${input.customerName},`,
      "",
      "Votre carte de crédits YogaOps est active.",
      `Carte : ${input.packName}`,
      `Crédits : ${input.creditCount} (1 crédit = 1 séance)`,
      `Valable pour : ${input.eligibilityLabel}`,
      `Valable jusqu'au : ${formatDateShortFr(input.expiresAt)} (les crédits non utilisés sont perdus à cette date)`,
      ...(input.payment ? ["", ...receiptLines(input.payment)] : []),
      "",
      "Vous pouvez réserver vos séances depuis le site.",
      "",
      "À bientôt,",
      "YogaOps",
    ].join("\n");

    await transporter.sendMail({
      from,
      to: input.customerEmail,
      cc: adminEmail || undefined,
      subject: input.payment
        ? "YogaOps - Achat de carte de crédits et reçu de paiement"
        : "YogaOps - Votre carte de crédits est active",
      text,
    });
  } catch (error) {
    console.error("Envoi du mail d'achat de carte impossible :", error);
  }
}

export type RefundMailInput = {
  customerName: string;
  customerEmail: string;
  /** Ce qui est remboursé (séance ou carte). */
  label: string;
  amountEur: number;
  /** Explication courte affichée à la cliente. */
  reason: string;
};

/** Confirmation de remboursement Stripe. Ne lève jamais d'erreur. */
export async function sendRefundEmail(input: RefundMailInput): Promise<void> {
  try {
    const transporter = getTransporter();
    if (!transporter) return;
    const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;
    const adminEmail = process.env.ADMIN_EMAIL;

    const text = [
      `Bonjour ${input.customerName},`,
      "",
      `Un remboursement de ${formatEuro(input.amountEur)} a été effectué sur votre moyen de paiement.`,
      `Objet : ${input.label}`,
      input.reason,
      "",
      "Le montant apparaît sur votre relevé sous quelques jours ouvrés, selon votre banque.",
      "",
      "À bientôt,",
      "YogaOps",
    ].join("\n");

    await transporter.sendMail({
      from,
      to: input.customerEmail,
      cc: adminEmail || undefined,
      subject: "YogaOps - Remboursement effectué",
      text,
    });
  } catch (error) {
    console.error("Envoi du mail de remboursement impossible :", error);
  }
}

export type CreditExpiryReminderMailInput = {
  customerName: string;
  customerEmail: string;
  cardName: string;
  remainingCredits: number;
  expiresAt: Date;
};

/** Rappel avant expiration d'une carte ou d'un crédit. Ne lève jamais d'erreur. */
export async function sendCreditExpiryReminderEmail(
  input: CreditExpiryReminderMailInput,
): Promise<boolean> {
  try {
    const transporter = getTransporter();
    if (!transporter) return false;
    const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;

    const text = [
      `Bonjour ${input.customerName},`,
      "",
      `Il vous reste ${input.remainingCredits} crédit${input.remainingCredits > 1 ? "s" : ""} sur « ${input.cardName} », valable${input.remainingCredits > 1 ? "s" : ""} jusqu'au ${formatDateShortFr(input.expiresAt)}.`,
      "Passé cette date, les crédits non utilisés sont perdus.",
      "",
      "Vous pouvez réserver une séance depuis le site.",
      "",
      "À bientôt,",
      "YogaOps",
    ].join("\n");

    await transporter.sendMail({
      from,
      to: input.customerEmail,
      subject: "YogaOps - Vos crédits arrivent bientôt à expiration",
      text,
    });
    return true;
  } catch (error) {
    console.error("Envoi du rappel d'expiration impossible :", error);
    return false;
  }
}

type SubscriptionActivationMailInput = {
  customerName: string;
  customerEmail: string;
  planName: string;
  courseTitle: string;
  endsAt: Date;
  bookedSlots: { startsAt: Date; zoomLink?: string | null }[];
};

export async function sendSubscriptionActivationEmail(
  input: SubscriptionActivationMailInput,
): Promise<void> {
  const transporter = getTransporter();
  if (!transporter) return;

  const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;
  const adminEmail = process.env.ADMIN_EMAIL;

  const endsAtLabel = input.endsAt.toLocaleDateString("fr-FR", { dateStyle: "long" });

  const slotLines = input.bookedSlots.map((s) => {
    const dateLabel = s.startsAt.toLocaleString("fr-FR", {
      dateStyle: "full",
      timeStyle: "short",
    });
    return s.zoomLink ? `  - ${dateLabel} → ${s.zoomLink}` : `  - ${dateLabel}`;
  });

  const hasZoom = input.bookedSlots.some((s) => s.zoomLink);

  const text = [
    `Bonjour ${input.customerName},`,
    "",
    `Votre abonnement "${input.planName}" est activé !`,
    `Cours : ${input.courseTitle}`,
    `Valable jusqu'au : ${endsAtLabel}`,
    "",
    `Vos ${input.bookedSlots.length} séances sont automatiquement réservées :`,
    ...slotLines,
    "",
    hasZoom
      ? "Les liens Zoom ci-dessus sont valables pour chaque séance."
      : "Les liens Zoom vous seront envoyés prochainement pour chaque séance.",
    "",
    "À bientôt sur le tapis,",
    "YogaOps",
  ].join("\n");

  await transporter.sendMail({
    from,
    to: input.customerEmail,
    cc: adminEmail || undefined,
    subject: `YogaOps - Abonnement activé : ${input.planName}`,
    text,
  });
}

/**
 * E-mail d'actualités (cours, ateliers, offres). N'est jamais envoyé sans la case cochée.
 * Chaque message contient un lien de désinscription vers le site.
 */
export async function sendPromotionalEmail(input: {
  memberId: string;
  email: string;
  marketingOptIn: boolean;
  subject: string;
  text: string;
}): Promise<boolean> {
  if (!memberAllowsPromotion({ marketingOptIn: input.marketingOptIn })) return false;

  const transporter = getTransporter();
  if (!transporter) return false;

  const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;
  const unsubscribe = marketingUnsubscribeUrl(input.memberId);
  const text = [
    input.text.trim(),
    "",
    "—",
    `Pour ne plus recevoir les actualités de YogaOps : ${unsubscribe}`,
  ].join("\n");

  await transporter.sendMail({
    from,
    to: input.email,
    subject: input.subject,
    text,
    headers: { "List-Unsubscribe": `<${unsubscribe}>` },
  });
  return true;
}

export async function sendContactEmail(input: ContactMailInput): Promise<void> {
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error("SMTP non configuré sur ce serveur.");
  }

  const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;
  const adminEmail = process.env.ADMIN_EMAIL ?? process.env.SMTP_USER;
  if (!adminEmail) return;

  const text = [
    "Nouveau message depuis le formulaire de contact YogaOps.",
    "",
    `Nom: ${input.fullName}`,
    `Email: ${input.email}`,
    "",
    "Message:",
    input.message,
  ].join("\n");

  await transporter.sendMail({
    from,
    to: adminEmail,
    replyTo: input.email,
    subject: `YogaOps - Nouveau contact de ${input.fullName}`,
    text,
  });
}
