import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

export type LegalRevision = {
  id: string;
  kind: string;
  content: string;
  createdAt: string;
};

export async function ensureLegalHistoryTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS LegalPageRevision (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      content TEXT NOT NULL,
      createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

export async function saveLegalRevision(kind: string, previousContent: string, nextContent: string) {
  if (previousContent === nextContent) return;
  await ensureLegalHistoryTable();
  await prisma.$executeRawUnsafe(
    "INSERT INTO LegalPageRevision (id, kind, content, createdAt) VALUES (?, ?, ?, CURRENT_TIMESTAMP)",
    randomUUID(),
    kind,
    previousContent,
  );
}

export async function listLegalRevisions(kind: string): Promise<LegalRevision[]> {
  await ensureLegalHistoryTable();
  return (await prisma.$queryRawUnsafe<LegalRevision[]>(
    "SELECT id, kind, content, createdAt FROM LegalPageRevision WHERE kind = ? ORDER BY datetime(createdAt) DESC LIMIT 30",
    kind,
  )) as LegalRevision[];
}

export async function getLegalRevision(id: string): Promise<LegalRevision | null> {
  await ensureLegalHistoryTable();
  const rows = (await prisma.$queryRawUnsafe<LegalRevision[]>(
    "SELECT id, kind, content, createdAt FROM LegalPageRevision WHERE id = ? LIMIT 1",
    id,
  )) as LegalRevision[];
  return rows?.[0] ?? null;
}
