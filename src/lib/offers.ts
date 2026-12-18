import { DISCOVERY_PRICE_EUR } from "@/lib/booking-policy";
import { getLandingContent, type LandingContent } from "@/lib/landing-content";
import { prisma } from "@/lib/prisma";
import {
  matchCourseBookingGroup,
  RESERVER_BOOKING_GROUPS,
  type ReserverBookingGroup,
} from "@/lib/reserver-config";

/**
 * Les trois cours proposés (collectif du mardi, collectif du vendredi, individuel).
 * SOURCE UNIQUE pour l'accueil, la page Réserver et la page Tarifs :
 * - nom, public, horaires, description, image → contenu du site (admin « Réserver une séance ») ;
 * - durée, places, prix → cours correspondant (admin « Cours »), le même que celui réservé.
 */
export type Offer = {
  group: ReserverBookingGroup;
  /** Public visé (ex. « Séances collectives — en ligne »). */
  label: string;
  /** Nom affiché sur la carte. */
  title: string;
  /** Nom du cours (fiche réservable), affiché en titre de carte. */
  courseName: string;
  /** Public visé, affiché sous le nom du cours. */
  audience: string;
  description: string;
  imageUrl: string;
  /** Horaires (ex. « Mardi, 12h20 à 13h »). */
  schedule: string;
  /** Phrase sous le prix, avec lien vers les cartes (champ admin « Cartes de crédits »). */
  creditsText: string;
  /** Cours réservable correspondant (null s'il a été supprimé). */
  course: {
    id: string;
    title: string;
    durationMin: number;
    capacity: number;
    priceEur: number;
    location: string;
  } | null;
  /** Pastilles de la carte, calculées à partir des champs ci-dessus. */
  meta: string[];
  href: string;
  /** Lien externe (WhatsApp) : ouvert dans un nouvel onglet. */
  external: boolean;
};

export type Offers = Record<ReserverBookingGroup, Offer>;

export function formatDurationFr(minutes: number): string {
  if (minutes >= 60 && minutes % 60 === 0) return `${minutes / 60} h`;
  if (minutes > 60) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
  return `${minutes} min`;
}

export function formatPriceEur(amount: number): string {
  return `${amount.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €`;
}

function buildMeta(group: ReserverBookingGroup, schedule: string, course: Offer["course"]): string[] {
  const location = course?.location === "presentiel" ? "Présentiel" : "En ligne";
  const duration = course ? formatDurationFr(course.durationMin) : "";
  const price = course ? `${formatPriceEur(course.priceEur)} la séance` : "";

  if (group === "individual") {
    return [duration, location, schedule, price].filter(Boolean);
  }
  const places = course ? `${course.capacity} places maximum` : "";
  return [schedule, duration, location, places, price].filter(Boolean);
}

export async function getOffers(landingInput?: LandingContent): Promise<Offers> {
  const landing = landingInput ?? (await getLandingContent());

  const courses = await prisma.course.findMany({
    where: { isActive: true, isWorkshop: false, isDiscovery: false },
    orderBy: { createdAt: "asc" },
  });

  function courseFor(group: ReserverBookingGroup): Offer["course"] {
    const candidates = courses
      .filter((c) => matchCourseBookingGroup(c, landing.reserverTechWomenMatch) === group)
      .sort((a, b) => Number(b.location === "en_ligne") - Number(a.location === "en_ligne"));
    const c = candidates[0];
    return c
      ? {
          id: c.id,
          title: c.title,
          durationMin: c.durationMin,
          capacity: c.capacity,
          priceEur: c.priceEur,
          location: c.location,
        }
      : null;
  }

  const base = {
    collective: {
      label: landing.offerCollectiveLabel,
      title: landing.offerCollectiveTitle,
      description: landing.offerCollectiveDescription,
      imageUrl: landing.collectiveOfferImageUrl,
      schedule: landing.offerCollectiveSchedule,
      creditsText: landing.offerCollectiveCredits,
    },
    techWomen: {
      label: landing.offerTechLabel,
      title: landing.offerTechTitle,
      description: landing.offerTechDescription,
      imageUrl: landing.techWomenOfferImageUrl,
      schedule: landing.offerTechSchedule,
      creditsText: landing.offerTechCredits,
    },
    individual: {
      label: landing.offerIndividualLabel,
      title: landing.offerIndividualTitle,
      description: landing.offerIndividualDescription,
      imageUrl: landing.individualOfferImageUrl,
      schedule: landing.offerIndividualSchedule,
      creditsText: landing.offerIndividualCredits,
    },
  } as const;

  const offers = {} as Offers;
  for (const group of RESERVER_BOOKING_GROUPS) {
    const course = courseFor(group);
    const courseName = course?.title.trim() || base[group].title;
    const audience =
      course?.title.trim() && course.title.trim() !== base[group].title.trim()
        ? base[group].title
        : "";
    offers[group] = {
      group,
      ...base[group],
      courseName,
      audience,
      course,
      meta: buildMeta(group, base[group].schedule, course),
      href: `/reserver-une-seance?type=${group}#creneaux`,
      external: false,
    };
  }
  return offers;
}

/** Prix de la séance découverte : celui du cours « découverte » s'il existe, sinon la valeur par défaut. */
export async function getDiscoveryPriceEur(): Promise<number> {
  const course = await prisma.course.findFirst({
    where: { isActive: true, isDiscovery: true },
    orderBy: { createdAt: "asc" },
    select: { priceEur: true },
  });
  return course?.priceEur ?? DISCOVERY_PRICE_EUR;
}
