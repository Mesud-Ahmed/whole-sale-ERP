import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(request: Request) {
  const body = await request.json();
  const {
    customerId,
    items,
    paidAmount = 0,
    method = "CASH",
    paymentStatus,
  } = body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "No items" }, { status: 400 });
  }

  const business = await prisma.business.findFirst();
  if (!business)
    return NextResponse.json({ error: "No business" }, { status: 400 });

  // validate stock and compute totals
  let total = 0;
  const prodIds = items.map((i: any) => Number(i.productId));
  const products = await prisma.product.findMany({
    where: { id: { in: prodIds } },
  });
  const prodMap: Record<number, any> = {};
  products.forEach((p) => (prodMap[p.id] = p));

  for (const it of items) {
    const pid = Number(it.productId);
    const qty = Number(it.quantity);
    if (!prodMap[pid])
      return NextResponse.json(
        { error: `Product ${pid} not found` },
        { status: 400 },
      );
    if (qty > prodMap[pid].currentStock)
      return NextResponse.json(
        { error: `Insufficient stock for ${prodMap[pid].name}` },
        { status: 400 },
      );
    const lineTotal = Number(it.unitPrice) * qty;
    total += lineTotal;
  }

  const paid = Number(paidAmount || 0);
  const outstanding = Math.max(0, total - paid);
  const status =
    paymentStatus || (paid >= total ? "PAID" : paid > 0 ? "PARTIAL" : "CREDIT");

  try {
    const result = await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.create({
        data: {
          businessId: business.id,
          customerId: customerId || null,
          userId: 1, // placeholder user; in MVP we default to first user
          totalAmount: total.toFixed(2),
          paidAmount: paid.toFixed(2),
          outstandingAmount: outstanding.toFixed(2),
          paymentStatus: status,
          items: {
            create: items.map((it: any) => ({
              productId: Number(it.productId),
              quantity: Number(it.quantity),
              unitPrice: Number(it.unitPrice).toFixed(2),
              subtotal: (Number(it.unitPrice) * Number(it.quantity)).toFixed(2),
            })),
          },
        },
      });

      // decrement stock and create inventory movements
      for (const it of items) {
        const pid = Number(it.productId);
        const qty = Number(it.quantity);
        await tx.product.update({
          where: { id: pid },
          data: { currentStock: { decrement: qty } },
        });
        await tx.inventoryMovement.create({
          data: {
            businessId: business.id,
            productId: pid,
            type: "SALE",
            quantity: qty,
            referenceId: sale.id,
            note: `Sale #${sale.id}`,
          },
        });
      }

      // create payment record if any paid
      let payment = null;
      if (paid > 0) {
        payment = await tx.payment.create({
          data: {
            businessId: business.id,
            customerId: customerId || null,
            saleId: sale.id,
            amount: paid.toFixed(2),
            method: method,
          },
        });
      }

      return { sale, payment };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to create sale" },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const filter = url.searchParams.get("filter");
  const customerId = url.searchParams.get("customerId");
  const status = url.searchParams.get("status");

  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([], { status: 200 });

  const where: any = { businessId: business.id };

  const now = new Date();
  if (filter === "today") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start);
    end.setDate(start.getDate() + 1);
    where.createdAt = { gte: start, lt: end };
  } else if (filter === "week") {
    const start = new Date(now);
    start.setDate(now.getDate() - 7);
    where.createdAt = { gte: start };
  } else if (filter === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    where.createdAt = { gte: start };
  }

  if (customerId) where.customerId = Number(customerId);
  if (status) where.paymentStatus = status;

  const sales = await prisma.sale.findMany({
    where,
    include: { customer: true, user: true },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return NextResponse.json(sales);
}
