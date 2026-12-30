import type { Metadata } from "next";
import { getSiteCopy } from "@/lib/site-copy";

export async function pageMetadata(key: string): Promise<Metadata> {
  const copy = await getSiteCopy();
  const seo = copy.seo[key] ?? { title: "YogaOps", description: "" };
  return {
    title: seo.title,
    description: seo.description,
  };
}
