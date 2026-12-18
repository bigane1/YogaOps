export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { readUploadFile } from "@/lib/serve-upload-file";

type RouteParams = { params: Promise<{ filename: string }> };

/** Compatibilite : anciennes URLs /uploads/... en base */
export async function GET(req: Request, { params }: RouteParams) {
  const { filename } = await params;
  const file = await readUploadFile(filename);
  if (!file) {
    return new NextResponse("Not found", { status: 404 });
  }

  const versioned = new URL(req.url).searchParams.has("v");
  return new NextResponse(new Uint8Array(file.buffer), {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": versioned
        ? "public, max-age=31536000, immutable"
        : "no-cache, must-revalidate",
    },
  });
}
