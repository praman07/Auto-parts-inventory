import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";
import { getCloudflareR2, StorageError, uploadTenantObject, type R2FileType } from "@/lib/storage/r2";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.create");
  if (errorResponse) return errorResponse;

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  const fileType = (formData?.get("fileType") as R2FileType) || "product_image";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file is required" }, { status: 400 });
  }

  try {
    const r2 = await getCloudflareR2();
    const result = await uploadTenantObject({
      db,
      r2,
      ctx,
      fileType,
      mimeType: file.type,
      fileName: file.name,
      body: await file.arrayBuffer(),
    });
    return NextResponse.json({ data: result }, { status: 201 });
  } catch (err) {
    if (err instanceof StorageError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.read");
  if (errorResponse) return errorResponse;

  const key = new URL(request.url).searchParams.get("key")?.trim();
  if (!key) return NextResponse.json({ error: "key is required" }, { status: 400 });

  const meta = await db
    .prepare(`SELECT object_key, mime_type FROM r2_objects WHERE object_key = ? AND business_id = ? LIMIT 1`)
    .bind(key, ctx.businessId)
    .first<{ object_key: string; mime_type: string }>();

  if (!meta) return NextResponse.json({ error: "Object not found" }, { status: 404 });

  const r2 = await getCloudflareR2();
  const obj = await r2.get(meta.object_key);
  if (!obj) return NextResponse.json({ error: "Object not found in R2" }, { status: 404 });

  const disposition = meta.mime_type === "application/pdf" ? "attachment" : "inline";
  return new NextResponse(obj.body as unknown as BodyInit, {
    headers: {
      "Content-Type": meta.mime_type,
      "Content-Disposition": disposition,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
