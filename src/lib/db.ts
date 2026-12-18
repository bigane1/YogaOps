import { CourseType, CreditEligibility, LocationType } from "@/generated/prisma/enums";
import { seedBlogIfMissing } from "@/lib/blog";
import {
  defaultLandingContent,
  ensureLandingContentTable,
  getLandingContent,
  seedLandingContentIfMissing,
} from "@/lib/landing-content";
import { CATEGORY_BY_CREDIT_COUNT } from "@/lib/credit-packs";
import { fixGluedWords } from "@/lib/french-spelling";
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

const DATA_FIXES_VERSION = "2026-12-18-course-copy";

/** Désactive (sans supprimer) les cartes de 3 séances en doublon ; garde une seule carte en vente. */
async function deactivateDuplicateThreeSessionPacks() {
  const active = await prisma.creditPack.findMany({
    where: { isSystem: false, isActive: true, creditCount: 3 },
    orderBy: { createdAt: "asc" },
  });
  if (active.length <= 1) return;

  const isReference = (pack: (typeof active)[number]) =>
    pack.eligibility === CreditEligibility.individuel &&
    pack.priceEur === 90 &&
    (pack.validityMonths === 3 || (pack.validityMonths === 0 && pack.validityDays === 90));
  // Le doublon est celui dont le nom contient « (valable 3 mois) » : on ne le garde jamais en priorité.
  const isLabelledDuplicate = (pack: (typeof active)[number]) => /valable/i.test(pack.name);
  const keep =
    active.find((pack) => isReference(pack) && !isLabelledDuplicate(pack)) ??
    active.find((pack) => !isLabelledDuplicate(pack)) ??
    active.find(isReference) ??
    active[0];

  const duplicateIds = active.filter((pack) => pack.id !== keep.id).map((pack) => pack.id);
  if (duplicateIds.length === 0) return;
  await prisma.creditPack.updateMany({
    where: { id: { in: duplicateIds } },
    data: { isActive: false },
  });
  console.info(
    `[data-fix] ${duplicateIds.length} carte(s) de 3 séances en doublon désactivée(s) ; conservée : « ${keep.name} »`,
  );
}

/**
 * Rangement automatique des cartes en vente : 4 / 8 / 16 séances → collectives,
 * 3 / 5 séances → individuelles. Les cartes inactives ne sont pas modifiées (les cartes déjà
 * achetées gardent leurs règles d'utilisation).
 */
const SHORT_OFFER_DESCRIPTIONS = {
  offerCollectiveDescription:
    "Un moment en petit groupe pour bouger, respirer et relâcher les tensions.",
  offerTechDescription:
    "Un moment entre femmes de la tech pour bouger, respirer et relâcher les tensions.",
  offerIndividualDescription:
    "Un moment rien qu'à vous, pour travailler sur ce qui vous pèse le plus.",
} as const;

/** Remplace une seule fois les descriptions affichées sur les trois cartes de cours. */
async function shortenOfferDescriptions() {
  const landing = await getLandingContent();
  console.info("[data-fix] anciennes descriptions de cours", {
    collectif: landing.offerCollectiveDescription,
    vendredi: landing.offerTechDescription,
    individuel: landing.offerIndividualDescription,
  });
  await prisma.$executeRawUnsafe(
    `UPDATE LandingContent
     SET offerCollectiveDescription = ?,
         offerTechDescription = ?,
         offerIndividualDescription = ?,
         offerCollectiveCredits = CASE WHEN offerCollectiveCredits IS NULL OR offerCollectiveCredits = '' THEN ? ELSE offerCollectiveCredits END,
         offerTechCredits = CASE WHEN offerTechCredits IS NULL OR offerTechCredits = '' THEN ? ELSE offerTechCredits END,
         offerIndividualCredits = CASE WHEN offerIndividualCredits IS NULL OR offerIndividualCredits = '' THEN ? ELSE offerIndividualCredits END
     WHERE id = 1`,
    SHORT_OFFER_DESCRIPTIONS.offerCollectiveDescription,
    SHORT_OFFER_DESCRIPTIONS.offerTechDescription,
    SHORT_OFFER_DESCRIPTIONS.offerIndividualDescription,
    defaultLandingContent.offerCollectiveCredits,
    defaultLandingContent.offerTechCredits,
    defaultLandingContent.offerIndividualCredits,
  );
}

async function classifyActivePacks() {
  const active = await prisma.creditPack.findMany({ where: { isSystem: false, isActive: true } });
  for (const pack of active) {
    const category = CATEGORY_BY_CREDIT_COUNT[pack.creditCount];
    if (!category || pack.eligibility === category) continue;
    await prisma.creditPack.update({ where: { id: pack.id }, data: { eligibility: category } });
    console.info(`[data-fix] carte « ${pack.name} » classée en ${category}`);
  }
}

/** Colonnes texte (libres) dans lesquelles on corrige les mots collés à « à ». */
const GLUED_WORD_TARGETS: Array<{ table: string; idColumn: string; columns: string[] }> = [
  { table: "CreditPack", idColumn: "id", columns: ["name", "description"] },
  { table: "Course", idColumn: "id", columns: ["title", "description", "benefits"] },
  { table: "PackagePlan", idColumn: "id", columns: ["name", "description"] },
  { table: "BlogPost", idColumn: "id", columns: ["title", "excerpt", "content"] },
];

async function fixGluedWordsInStoredTexts() {
  const targets = [...GLUED_WORD_TARGETS];
  // LandingContent : toutes les colonnes texte (hors liens et images).
  const landingRows = (await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
    "SELECT * FROM LandingContent WHERE id = 1 LIMIT 1",
  )) as Array<Record<string, unknown>>;
  const landingColumns = Object.entries(landingRows?.[0] ?? {})
    .filter(([column, value]) => /^[A-Za-z0-9_]+$/.test(column) && column !== "id" && typeof value === "string")
    .map(([column]) => column);
  targets.push({ table: "LandingContent", idColumn: "id", columns: landingColumns });

  for (const { table, idColumn, columns } of targets) {
    for (const column of columns) {
      let rows: Array<{ id: unknown; value: unknown }> = [];
      try {
        rows = (await prisma.$queryRawUnsafe<Array<{ id: unknown; value: unknown }>>(
          `SELECT ${idColumn} AS id, ${column} AS value FROM ${table}`,
        )) as Array<{ id: unknown; value: unknown }>;
      } catch {
        continue; // table ou colonne absente (ex. blog pas encore créé)
      }
      for (const row of rows) {
        if (typeof row.value !== "string") continue;
        const fixed = fixGluedWords(row.value);
        if (fixed === row.value) continue;
        await prisma.$executeRawUnsafe(
          `UPDATE ${table} SET ${column} = ? WHERE ${idColumn} = ?`,
          fixed,
          row.id,
        );
        console.info(`[data-fix] mots collés corrigés : ${table}.${column} (id ${String(row.id)})`);
      }
    }
  }
}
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

  // 4. Cartes de 3 séances individuelles en doublon : on ne garde en vente que la carte de référence
  //    (individuel, 90 €, 3 mois). Les doublons sont désactivés, jamais supprimés : l'historique des
  //    achats et les crédits des comptes concernés restent intacts.
  await deactivateDuplicateThreeSessionPacks();

  // 5. Mots collés à « à » (« moisà » → « mois à », etc.) dans les textes déjà enregistrés.
  await fixGluedWordsInStoredTexts();

  // 6. Classement des cartes en vente : collectives (4, 8, 16 séances) ou individuelles (3, 5 séances).
  await classifyActivePacks();

  // 7. Descriptions des trois cours : texte court, sans prix, horaire ni WhatsApp.
  //    Les autres champs (nom, public, horaires, durée, places, prix) ne sont pas modifiés.
  await shortenOfferDescriptions();
  await prisma.$executeRawUnsafe(
    "UPDATE LandingContent SET dataFixesVersion = ? WHERE id = 1",
    DATA_FIXES_VERSION,
  );
}
