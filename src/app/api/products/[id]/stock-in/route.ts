import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  const id = Number(params.id);
  const body = await request.json();
  const qty = Number(body.quantity || 0);
  const note = body.note || null;

  if (qty <= 0)
    return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });

  const prod = await prisma.product.update({
    where: { id },
    data: { currentStock: { increment: qty } },
  });

  const business = await prisma.business.findFirst();
  await prisma.inventoryMovement.create({
    data: {
      businessId: business ? business.id : 0,
      productId: id,
      type: "STOCK_IN",
      quantity: qty,
      note,
    },
  });

  return NextResponse.json(prod);
}
