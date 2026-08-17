import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function GET(request: Request) {
  const { search } = Object.fromEntries(new URL(request.url).searchParams);
  const where: any = { businessId: (await prisma.business.findFirst())?.id };
  if (search) {
    where.OR = [
      { name: { contains: String(search), mode: "insensitive" } },
      { sku: { contains: String(search), mode: "insensitive" } },
      { category: { contains: String(search), mode: "insensitive" } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    orderBy: { name: "asc" },
  });
  return NextResponse.json(products);
}

export async function POST(request: Request) {
  const body = await request.json();
  const business = await prisma.business.findFirst();
  if (!business)
    return NextResponse.json({ error: "No business" }, { status: 400 });

  const created = await prisma.product.create({
    data: {
      businessId: business.id,
      name: body.name,
      sku: body.sku || null,
      category: body.category || null,
      unit: body.unit || null,
      sellingPrice: body.sellingPrice ?? 0,
      purchasePrice: body.purchasePrice ?? null,
      currentStock: body.currentStock ?? 0,
      minimumStock: body.minimumStock ?? 0,
      active: body.active ?? true,
    },
  });

  // initial stock-in movement if starting stock > 0
  if (created.currentStock && created.currentStock > 0) {
    await prisma.inventoryMovement.create({
      data: {
        businessId: business.id,
        productId: created.id,
        type: "STOCK_IN",
        quantity: created.currentStock,
        note: "Initial stock",
      },
    });
  }

  return NextResponse.json(created);
}
