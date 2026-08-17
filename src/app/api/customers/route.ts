import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function GET(request: Request) {
  const { search } = Object.fromEntries(new URL(request.url).searchParams);
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([], { status: 200 });

  const where: any = { businessId: business.id };
  if (search) {
    where.OR = [
      { name: { contains: String(search), mode: "insensitive" } },
      { phone: { contains: String(search), mode: "insensitive" } },
    ];
  }

  const customers = await prisma.customer.findMany({
    where,
    orderBy: { name: "asc" },
  });
  return NextResponse.json(customers);
}

export async function POST(request: Request) {
  const body = await request.json();
  const business = await prisma.business.findFirst();
  if (!business)
    return NextResponse.json({ error: "No business" }, { status: 400 });

  const created = await prisma.customer.create({
    data: {
      businessId: business.id,
      name: body.name,
      phone: body.phone || null,
      address: body.address || null,
      creditLimit: body.creditLimit ?? null,
    },
  });
  return NextResponse.json(created);
}
