/**
 * Règles d'annulation et de crédits — source unique.
 * Les valeurs marquées [À CONFIRMER] sont des valeurs par défaut : il suffit de
 * modifier la constante correspondante ci-dessous pour changer la règle partout
 * (pages, e-mails, calculs).
 */

/** Cours collectifs : annulation possible jusqu'à 24 h avant le début du cours. */
export const COLLECTIVE_CANCEL_HOURS = 24;

/** Cours individuels : annulation ou report possible jusqu'à 48 h avant la séance. */
export const INDIVIDUAL_CANCEL_HOURS = 48;

/**
 * [À CONFIRMER] Validité (en mois) du crédit créé quand une séance payée à l'unité
 * est annulée dans les délais. Le mois est compté à partir de la date d'annulation.
 */
export const UNIT_CREDIT_VALIDITY_MONTHS = 3;

/**
 * [À CONFIRMER] Si la carte utilisée a expiré entre la réservation et l'annulation,
 * le crédit recrédité est valable ce nombre de jours à partir de l'annulation.
 */
export const EXPIRED_CARD_CREDIT_VALIDITY_DAYS = 14;

/**
 * [À CONFIRMER] Rappel par e-mail ce nombre de jours avant l'expiration d'une carte
 * (ou d'un crédit créé à l'annulation d'une séance à l'unité).
 */
export const EXPIRY_REMINDER_DAYS_BEFORE = 7;

/** Délai légal de rétractation sur l'achat d'une carte de crédits. */
export const WITHDRAWAL_DAYS = 14;

/** Tarif de la séance découverte (affiché sur la page Tarifs si aucun cours « découverte » n'existe). */
export const DISCOVERY_PRICE_EUR = 15;

export type CancelableCourse = { type: string };

/** Nombre d'heures avant le début en dessous duquel l'annulation n'est plus possible. */
export function cancelWindowHours(course: CancelableCourse): number {
  return course.type === "individuel" ? INDIVIDUAL_CANCEL_HOURS : COLLECTIVE_CANCEL_HOURS;
}

/** Dernier instant auquel la cliente peut encore annuler. */
export function cancelDeadline(startsAt: Date, course: CancelableCourse): Date {
  return new Date(startsAt.getTime() - cancelWindowHours(course) * 60 * 60 * 1000);
}

export function isCancellationAllowed(
  startsAt: Date,
  course: CancelableCourse,
  now: Date = new Date(),
): boolean {
  return now.getTime() <= cancelDeadline(startsAt, course).getTime();
}

/** Message affiché quand le bouton « Annuler » est désactivé. */
export function cancellationBlockedMessage(course: CancelableCourse): string {
  return `Annulation impossible à moins de ${cancelWindowHours(course)} h du cours.`;
}

/** Ajoute des mois calendaires (le jour est conservé, ou ramené en fin de mois). */
export function addCalendarMonths(from: Date, months: number): Date {
  const d = new Date(from);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
}

export function formatDateShortFr(date: Date): string {
  return date.toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
}
