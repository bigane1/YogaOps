import { CreditEligibility, CourseType } from "@/generated/prisma/enums";
import { addCalendarMonths } from "@/lib/booking-policy";

export function eligibilityLabel(value: CreditEligibility | string): string {
  switch (value) {
    case CreditEligibility.individuel:
    case "individuel":
      return "Cours individuels";
    case CreditEligibility.collectif:
    case "collectif":
      return "Cours collectifs";
    case CreditEligibility.decouverte:
    case "decouverte":
      return "Séance découverte";
    default:
      return "Individuels et collectifs";
  }
}

/**
 * Une carte est-elle utilisable pour ce cours ?
 * - collectif : tous les cours collectifs (mardi et vendredi) ;
 * - individuel : uniquement les cours individuels (hors séance découverte) ;
 * - découverte : uniquement une séance découverte.
 */
export function packMatchesCourseType(
  eligibility: CreditEligibility | string,
  courseType: CourseType | string,
  isDiscovery = false,
): boolean {
  if (eligibility === CreditEligibility.decouverte || eligibility === "decouverte") {
    return isDiscovery;
  }
  if (isDiscovery) {
    return eligibility === CreditEligibility.both || eligibility === "both";
  }
  if (eligibility === CreditEligibility.both || eligibility === "both") return true;
  return eligibility === courseType;
}

/** Type de crédit créé quand une séance payée à l'unité est annulée. */
export function eligibilityForCourse(course: {
  type: string;
  isDiscovery?: boolean;
}): CreditEligibility {
  if (course.isDiscovery) return CreditEligibility.decouverte;
  return course.type === "individuel" ? CreditEligibility.individuel : CreditEligibility.collectif;
}

export function addValidityDays(from: Date, days: number): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d;
}

/** Date d'expiration d'une carte achetée : mois calendaires si renseignés, sinon jours. */
export function computePackExpiry(
  pack: { validityMonths: number; validityDays: number },
  from: Date,
): Date {
  return pack.validityMonths > 0
    ? addCalendarMonths(from, pack.validityMonths)
    : addValidityDays(from, pack.validityDays);
}

/** « 1 mois », « 3 mois », « 6 mois » ou « 45 jours ». */
export function packValidityLabel(pack: { validityMonths: number; validityDays: number }): string {
  if (pack.validityMonths > 0) return `${pack.validityMonths} mois`;
  if (pack.validityDays >= 28 && pack.validityDays % 30 === 0) {
    return `${pack.validityDays / 30} mois`;
  }
  if (pack.validityDays === 365) return "1 an";
  return `${pack.validityDays} jours`;
}
