import { CourseType, CreditEligibility, LocationType } from "@/generated/prisma/enums";
import { seedBlogIfMissing } from "@/lib/blog";
import {
  defaultLandingContent,
  ensureLandingContentTable,
  getLandingContent,
  seedLandingContentIfMissing,
} from "@/lib/landing-content";
import { prisma } from "@/lib/prisma";
import { matchCourseBookingGroup } from "@/lib/reserver-config";
import {
  siteDayStartUtc,
  toSiteDateKey,
} from "@/lib/site-timezone";

export {
  formatSiteDate,
  parseSiteDateTimeLocal,
  siteDayEndUtc,
  siteDayStartUtc,
  startOfSiteDay,
  toSiteDateKey,
  toSiteDateTimeLocalInputValue,
} from "@/lib/site-timezone";

export function formatDateFR(date: Date): string {
  return date.toLocaleString("fr-FR", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/Paris",
  });
}

export function formatTimeFR(date: Date): string {
  return date.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** @deprecated Utiliser toSiteDateKey (fuseau Europe/Paris). */
export function toLocalDateKey(date: Date): string {
  return toSiteDateKey(date);
}

/** @deprecated Utiliser siteDayStartUtc. */
export function parseLocalDateKey(isoDate: string): Date {
  return siteDayStartUtc(isoDate);
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

// Semaine calendrier (lundi 00:00) pour les quotas abonnement
export function startOfWeekMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // Sun=0..Sat=6
  const mondayOffset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + mondayOffset);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Les trois cours proposés sur l'accueil et la page Réserver (créés une seule fois, à l'installation). */
async function createDefaultBookableCourses() {
  const landing = await getLandingContent();

  const collective = await prisma.course.create({
    data: {
      title: "Cours collectif du mardi",
      description: landing.offerCollectiveDescription,
      type: CourseType.collectif,
      location: LocationType.en_ligne,
      durationMin: 40,
      priceEur: 15,
      capacity: 4,
    },
  });
  const techWomen = await prisma.course.create({
    data: {
      title: "Cours collectif du vendredi",
      description: landing.offerTechDescription,
      type: CourseType.collectif,
      location: LocationType.en_ligne,
      durationMin: 40,
      priceEur: 15,
      capacity: 4,
    },
  });
  await prisma.course.create({
    data: {
      title: "Cours individuel",
      description: landing.offerIndividualDescription,
      type: CourseType.individuel,
      location: LocationType.en_ligne,
      durationMin: 60,
      priceEur: 35,
      capacity: 1,
    },
  });

  return { collective, techWomen };
}

export async function ensureSeedData() {
  await seedLandingContentIfMissing();
  await seedBlogIfMissing();

  // Plus aucune création automatique de cours après l'installation : un cours supprimé
  // depuis le backoffice ne doit jamais réapparaître au chargement d'une page.
  const existing = await prisma.course.count();
  if (existing === 0) {
    const { collective, techWomen } = await createDefaultBookableCourses();

    await prisma.packagePlan.create({
      data: {
        name: "Nidra",
        description: "Plan legacy (non proposé aux clientes).",
        priceEur: 79,
        sessionCount: 6,
        validityDays: 30,
      },
    });

    const now = new Date();
    const slots = [
      { days: 2, hour: 12, courseId: collective.id, available: 4 },
      { days: 3, hour: 12, courseId: techWomen.id, available: 4 },
    ];

    await prisma.timeSlot.createMany({
      data: slots.map((slot) => {
        const startsAt = new Date(now);
        startsAt.setDate(startsAt.getDate() + slot.days);
        startsAt.setHours(slot.hour, 20, 0, 0);
        return {
          courseId: slot.courseId,
          startsAt,
          available: slot.available,
        };
      }),
    });
  }

  await runOneTimeDataFixes();
}

/** Les cartes de crédits de la page Tarifs (collectif : 4 / 8 / 16 séances, individuel : 3 / 5 séances). */
const TARIF_CREDIT_PACKS = [
  {
    name: "Carte 4 séances",
    description: "Valable sur tous les cours collectifs (mardi et vendredi).",
    creditCount: 4,
    priceEur: 52,
    validityMonths: 1,
    eligibility: CreditEligibility.collectif,
  },
  {
    name: "Carte 8 séances",
    description: "Valable sur tous les cours collectifs (mardi et vendredi).",
    creditCount: 8,
    priceEur: 96,
    validityMonths: 3,
    eligibility: CreditEligibility.collectif,
  },
  {
    name: "Carte 16 séances",
    description: "Valable sur tous les cours collectifs (mardi et vendredi).",
    creditCount: 16,
    priceEur: 176,
    validityMonths: 6,
    eligibility: CreditEligibility.collectif,
  },
  {
    name: "Carte 3 séances individuelles",
    description: "Valable uniquement pour les cours individuels.",
    creditCount: 3,
    priceEur: 90,
    validityMonths: 3,
    eligibility: CreditEligibility.individuel,
  },
  {
    name: "Carte 5 séances individuelles",
    description: "Valable uniquement pour les cours individuels.",
    creditCount: 5,
    priceEur: 150,
    validityMonths: 6,
    eligibility: CreditEligibility.individuel,
  },
] as const;

const DATA_FIXES_VERSION = "2026-12-friday-course";

/**
 * Corrections de données exécutées une seule fois (marqueur en base) :
 * 1. suppression du doublon « Yoga Femmes Tech » (créé automatiquement par l'ancien code) ;
 * 2. mise en place des cartes de crédits de la page Tarifs (les anciennes cartes sont désactivées,
 *    pas supprimées : les cartes déjà achetées restent valables).
 */
async function runOneTimeDataFixes() {
  await ensureLandingContentTable();
  const rows = (await prisma.$queryRawUnsafe<Array<{ dataFixesVersion: string | null }>>(
    "SELECT dataFixesVersion FROM LandingContent WHERE id = 1 LIMIT 1",
  )) as Array<{ dataFixesVersion: string | null }>;
  if (!rows?.[0] || rows[0].dataFixesVersion === DATA_FIXES_VERSION) return;

  const landing = await getLandingContent();

  // 1. Doublon « Yoga Femmes Tech » : retiré seulement s'il existe un autre cours Femmes Tech.
  const activeCourses = await prisma.course.findMany({
    where: { isActive: true, isWorkshop: false },
  });
  for (const duplicate of activeCourses.filter(
    (course) => course.title.trim().toLowerCase() === "yoga femmes tech",
  )) {
    const hasOtherTechCourse = activeCourses.some(
      (course) =>
        course.id !== duplicate.id &&
        matchCourseBookingGroup(course, landing.reserverTechWomenMatch) === "techWomen",
    );
    if (!hasOtherTechCourse) continue;

    const bookingCount = await prisma.booking.count({
      where: { slot: { courseId: duplicate.id } },
    });
    if (bookingCount > 0) {
      await prisma.course.update({ where: { id: duplicate.id }, data: { isActive: false } });
    } else {
      await prisma.$transaction(async (tx) => {
        await tx.timeSlot.deleteMany({ where: { courseId: duplicate.id } });
        await tx.course.delete({ where: { id: duplicate.id } });
      });
    }
  }

  // 2. Cartes de crédits de la page Tarifs.
  const alreadyThere = await prisma.creditPack.count({
    where: { name: { in: TARIF_CREDIT_PACKS.map((pack) => pack.name) }, isSystem: false },
  });
  if (alreadyThere === 0) {
    await prisma.creditPack.updateMany({
      where: { isSystem: false, isActive: true },
      data: { isActive: false },
    });
    await prisma.creditPack.createMany({
      data: TARIF_CREDIT_PACKS.map((pack) => ({
        ...pack,
        validityDays: pack.validityMonths * 30,
        isActive: true,
      })),
    });
  }

  // 3. Cours du vendredi : un seul cours, « Cours collectif du vendredi » (plus de « Femmes Tech »
  //    comme cours à réserver). Le classement se fait sur « vendredi » dans le titre.
  await prisma.$executeRawUnsafe(
    "UPDATE LandingContent SET reserverTechWomenMatch = ? WHERE id = 1 AND lower(trim(reserverTechWomenMatch)) IN ('femmes tech', 'femmes-tech', 'yoga femmes tech', '')",
    "vendredi",
  );
  await prisma.$executeRawUnsafe(
    "UPDATE LandingContent SET techWomenCtaLabel = ? WHERE id = 1 AND techWomenCtaLabel LIKE 'Rejoindre la session%'",
    defaultLandingContent.techWomenCtaLabel,
  );
  await prisma.$executeRawUnsafe(
    "UPDATE LandingContent SET offerTechLabel = ? WHERE id = 1 AND offerTechLabel LIKE '%Femmes Tech%'",
    defaultLandingContent.offerTechLabel,
  );
  // Coordonnées affichées sur Contact et dans le pied de page.
  await prisma.$executeRawUnsafe(
    "UPDATE LandingContent SET footerEmail = ?, footerPhone = ?, footerAddress = ? WHERE id = 1",
    "basma@yogaops.fr",
    "07 60 44 13 72",
    "Carrières-sous-Poissy",
  );
  const fridayCourses = await prisma.course.findMany({
    where: { title: { contains: "vendredi" }, isWorkshop: false },
  });
  for (const course of fridayCourses) {
    const cleaned = course.title.replace(/\s*:\s*femmes tech\s*$/i, "").trim();
    if (cleaned && cleaned !== course.title) {
      await prisma.course.update({ where: { id: course.id }, data: { title: cleaned } });
    }
  }

  await prisma.$executeRawUnsafe(
    "UPDATE LandingContent SET dataFixesVersion = ? WHERE id = 1",
    DATA_FIXES_VERSION,
  );
}
