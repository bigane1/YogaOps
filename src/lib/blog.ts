import { prisma } from "@/lib/prisma";

export type BlogPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
};

function toSlug(input: string): string {
  const normalized = input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const slug = normalized
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || `article-${Date.now()}`;
}

export async function ensureBlogTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS BlogPost (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      coverImage TEXT NOT NULL DEFAULT '',
      isPublished INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const columns = (await prisma.$queryRawUnsafe<{ name: string }[]>(
    "PRAGMA table_info(BlogPost)",
  )) as { name: string }[];
  const existingColumns = new Set(columns.map((c) => c.name));
  if (!existingColumns.has("coverImage")) {
    await prisma.$executeRawUnsafe(
      "ALTER TABLE BlogPost ADD COLUMN coverImage TEXT NOT NULL DEFAULT ''",
    );
  }
}

export async function seedBlogIfMissing() {
  await ensureBlogTable();
  const existing = (await prisma.$queryRawUnsafe<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM BlogPost",
  )) as { count: number }[];
  if (Number(existing?.[0]?.count ?? 0) > 0) {
    await seedSouplesseArticleIfMissing();
    return;
  }

  const title = "Yoga sur chaise au travail: 5 minutes anti-stress";
  await prisma.$executeRawUnsafe(
    `INSERT INTO BlogPost (title, slug, excerpt, content, coverImage, isPublished, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, '', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
    title,
    toSlug(title),
    "Une routine simple pour relâcher les tensions du dos et respirer mieux au bureau.",
    "Le yoga sur chaise est idéal pour les femmes actives et les équipes en entreprise. En quelques minutes, vous pouvez relâcher la nuque, détendre les épaules et calmer le mental. Cette pratique aide à réduire la pression au travail et a prévenir les douleurs liées à la posture.",
  );

  await seedSouplesseArticleIfMissing();
}

const SOUPLESSE_SLUG = "je-ne-suis-pas-souple-je-ne-suis-pas-sportive";

export async function seedSouplesseArticleIfMissing() {
  await ensureBlogTable();
  const existing = (await prisma.$queryRawUnsafe<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM BlogPost WHERE slug = ?",
    SOUPLESSE_SLUG,
  )) as { count: number }[];
  if (Number(existing?.[0]?.count ?? 0) > 0) return;

  const title = '"Je ne suis pas souple, je ne suis pas sportive" — pourquoi ce n\'est pas un problème';
  const excerpt =
    "Ce n'est pas un problème. Ce n'est même pas un point de départ pertinent pour une séance YogaOps.";
  const content = `C'est la phrase que j'entends le plus souvent avant une première séance. Presque toujours dite comme une excuse, avant même d'avoir commencé.

Alors autant le dire clairement dès le départ : ce n'est pas un problème. Ce n'est même pas un point de départ pertinent.

## Ce que les séances YogaOps ne sont pas

Il n'y a pas de posture a réussir. Pas de niveau a atteindre. Pas de comparaison, même silencieuse, avec la personne a cote de vous à l'écran.

Une séance YogaOps, c'est un moment de mouvement, de respiration et de relâchement, pense pour un corps qui a passe la matinée assis devant un écran.

Vous n'avez rien a prouver. Il n'y a d'ailleurs personne a qui le prouver.

## D'ou vient cette idée reçue

La confusion vient souvent d'images : des postures spectaculaires, des corps très souples, des comptes Instagram ou tout semble fluide et facile. Ca n'a rien a voir avec ce qui se passe réellement pendant 40 minutes à la mi-journée.

Ce qu'on travaille, ce n'est pas l'amplitude d'un mouvement. C'est la capacité a ralentir, a desserrer une mâchoire, à faire descendre des épaules qui vivent remontées depuis le matin. Ca ne demande aucune souplesse. Ca demande juste de se rendre disponible quelques minutes.

## Ce qui compte vraiment

Chaque mouvement propose a une version accessible, quel que soit votre point de départ. Une hanche raide, un dos qui a mal, une nuque bloquée par des heures de visio : ce sont exactement les corps pour lesquels ces séances sont pensées, pas une exception a accommoder.

La seule chose qui compte, c'est d'arriver. Le reste s'ajuste avec vous, à votre rythme, séance après séance.

## Pour qui c'est fait

Pour les femmes qui n'ont jamais pratique. Pour celles qui ont essaye une fois, il y a longtemps, et qui n'ont pas aime se sentir en décalage. Pour celles qui pensent, sincèrement, que "ce n'est pas pour elles".

Ce sont précisément les personnes pour qui YogaOps a été pense.

---

*Envie de le vérifier par vous-même ? Votre première séance est offerte.*`;

  await prisma.$executeRawUnsafe(
    `INSERT INTO BlogPost (title, slug, excerpt, content, coverImage, isPublished, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, '', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
    title,
    SOUPLESSE_SLUG,
    excerpt,
    content,
  );
}

export async function listPublishedBlogPosts(): Promise<BlogPost[]> {
  await seedBlogIfMissing();
  await seedSouplesseArticleIfMissing();
  return (await prisma.$queryRawUnsafe<BlogPost[]>(
    `SELECT id, title, slug, excerpt, content, coverImage, isPublished, createdAt, updatedAt
     FROM BlogPost
     WHERE isPublished = 1
     ORDER BY datetime(createdAt) DESC`,
  )) as BlogPost[];
}

export async function getPublishedBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  await seedBlogIfMissing();
  const rows = (await prisma.$queryRawUnsafe<BlogPost[]>(
    `SELECT id, title, slug, excerpt, content, coverImage, isPublished, createdAt, updatedAt
     FROM BlogPost
     WHERE slug = ? AND isPublished = 1
     LIMIT 1`,
    slug,
  )) as BlogPost[];
  return rows?.[0] ?? null;
}

export async function listAdminBlogPosts(): Promise<BlogPost[]> {
  await seedBlogIfMissing();
  return (await prisma.$queryRawUnsafe<BlogPost[]>(
    `SELECT id, title, slug, excerpt, content, coverImage, isPublished, createdAt, updatedAt
     FROM BlogPost
     ORDER BY datetime(createdAt) DESC`,
  )) as BlogPost[];
}

export async function createBlogPostInDb(input: {
  title: string;
  excerpt: string;
  content: string;
  coverImage: string;
  isPublished: boolean;
}): Promise<string> {
  await seedBlogIfMissing();
  const slug = toSlug(input.title);
  const baseSlug = slug;
  let counter = 1;
  let uniqueSlug = baseSlug;

  while (true) {
    const rows = (await prisma.$queryRawUnsafe<{ count: number }[]>(
      "SELECT COUNT(*) as count FROM BlogPost WHERE slug = ?",
      uniqueSlug,
    )) as { count: number }[];
    if (Number(rows?.[0]?.count ?? 0) === 0) break;
    counter += 1;
    uniqueSlug = `${baseSlug}-${counter}`;
  }

  await prisma.$executeRawUnsafe(
    `INSERT INTO BlogPost (title, slug, excerpt, content, coverImage, isPublished, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
    input.title,
    uniqueSlug,
    input.excerpt,
    input.content,
    input.coverImage,
    input.isPublished ? 1 : 0,
  );
  return uniqueSlug;
}

export async function updateBlogPostInDb(input: {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  coverImage: string;
  isPublished: boolean;
}): Promise<string | null> {
  await seedBlogIfMissing();
  const rows = (await prisma.$queryRawUnsafe<{ slug: string }[]>(
    "SELECT slug FROM BlogPost WHERE id = ? LIMIT 1",
    input.id,
  )) as { slug: string }[];
  const slug = rows?.[0]?.slug ?? null;

  await prisma.$executeRawUnsafe(
    `UPDATE BlogPost
     SET title = ?,
         excerpt = ?,
         content = ?,
         coverImage = ?,
         isPublished = ?,
         updatedAt = CURRENT_TIMESTAMP
     WHERE id = ?`,
    input.title,
    input.excerpt,
    input.content,
    input.coverImage,
    input.isPublished ? 1 : 0,
    input.id,
  );
  return slug;
}

export async function deleteBlogPostInDb(id: number) {
  await seedBlogIfMissing();
  await prisma.$executeRawUnsafe("DELETE FROM BlogPost WHERE id = ?", id);
}
