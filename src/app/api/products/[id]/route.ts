import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const id = Number(params.id);
  const body = await request.json();

  if (body.action === "toggleActive") {
    const prod = await prisma.product.findUnique({ where: { id } });
    if (!prod)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    const updated = await prisma.product.update({
      where: { id },
      data: { active: !prod.active },
    });
    return NextResponse.json(updated);
  }

  // generic update
  const data: any = {};
  for (const key of [
    "name",
    "sku",
    "category",
    "unit",
    "sellingPrice",
    "purchasePrice",
    "minimumStock",
    "active",
  ]) {
    if (key in body) data[key] = body[key];
  }
  const updated = await prisma.product.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } },
) {
  const id = Number(params.id);
  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
