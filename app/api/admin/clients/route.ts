import { NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { withAdmin } from "@/lib/admin-api";
import { listClients } from "@/lib/clients";
import { prisma } from "@/lib/db";
import { isOwner } from "@/lib/permissions";
import { clientCreateSchema, clientFromSourceSchema, clientListQuerySchema } from "@/lib/validation/portal";

export const dynamic = "force-dynamic";

export const GET = withAdmin(async (req, _ctx, admin) => {
  const parsed = clientListQuerySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return validationError(parsed.error);
  const rows = await listClients(admin, parsed.data);
  return NextResponse.json({ clients: rows }, { headers: { "Cache-Control": "no-store" } });
});

/**
 * Create a client: either from explicit fields, or `{ fromInquiryId }` / `{ fromBookingId }` to prefill
 * from an existing record. Returns 409 CONFLICT with the existing id when the email is already a client.
 */
export const POST = withAdmin(async (req, _ctx, admin) => {
  const json = await readJson(req);
  let input;
  const source = clientFromSourceSchema.safeParse(json);
  if (source.success) {
    const src = source.data.fromInquiryId
      ? await prisma.inquiry.findUnique({ where: { id: source.data.fromInquiryId } })
      : await prisma.booking.findUnique({ where: { id: source.data.fromBookingId! } });
    if (!src) return apiError(404, "NOT_FOUND", "Source record not found.");
    input = {
      name: src.name,
      email: src.email,
      phone: src.phone ?? undefined,
      company: src.company ?? undefined,
      entityType: "entityType" in src ? (src.entityType ?? null) : null,
      services: src.serviceInterest === "OTHER" ? [] : [src.serviceInterest],
    };
  } else {
    input = json;
  }
  const parsed = clientCreateSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;
  // Staff can only create clients assigned to themselves.
  const assignedToId = isOwner(admin) ? (data.assignedToId ?? null) : admin.userId;

  const existing = await prisma.client.findUnique({ where: { email: data.email }, select: { id: true } });
  if (existing) {
    return NextResponse.json(
      { error: { code: "CONFLICT", message: "This email is already a client.", fields: { email: "Already a client" } }, id: existing.id },
      { status: 409 },
    );
  }
  const created = await prisma.client.create({ data: { ...data, assignedToId } });
  return NextResponse.json({ id: created.id }, { status: 201 });
});
