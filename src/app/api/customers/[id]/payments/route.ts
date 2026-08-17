import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  const customerId = Number(params.id);
  const body = await request.json();
  const amount = Number(body.amount);
  const method = body.method || "CASH";
  const saleId = body.saleId ? Number(body.saleId) : null;

  if (!amount || amount <= 0)
    return NextResponse.json({ error: "Invalid amount" }, { status: 400 });

  const business = await prisma.business.findFirst();
  if (!business)
    return NextResponse.json({ error: "No business" }, { status: 400 });

  // compute customer's outstanding balance
  const sales = await prisma.sale.findMany({
    where: { customerId, outstandingAmount: { gt: 0 } },
    orderBy: { createdAt: "asc" },
  });
  const customerOutstanding = sales.reduce(
    (s, r) => s + Number(r.outstandingAmount || 0),
    0,
  );
  if (amount > customerOutstanding)
    return NextResponse.json(
      { error: "Payment exceeds outstanding balance" },
      { status: 400 },
    );

  try {
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          businessId: business.id,
          customerId,
          saleId: saleId || null,
          amount,
          method,
        },
      });

      let remaining = amount;
      // if saleId supplied, only apply to that sale
      if (saleId) {
        const sale = await tx.sale.findUnique({ where: { id: saleId } });
        if (sale) {
          const apply = Math.min(
            remaining,
            Number(sale.outstandingAmount || 0),
          );
          const newPaid = Number(sale.paidAmount || 0) + apply;
          const newOutstanding = Math.max(
            0,
            Number(sale.totalAmount || 0) - newPaid,
          );
          const status =
            newOutstanding === 0 ? "PAID" : newPaid > 0 ? "PARTIAL" : "CREDIT";
          await tx.sale.update({
            where: { id: saleId },
            data: {
              paidAmount: newPaid,
              outstandingAmount: newOutstanding,
              paymentStatus: status,
            },
          });
          remaining -= apply;
        }
      } else {
        // apply to oldest outstanding sales
        for (const s of sales) {
          if (remaining <= 0) break;
          const apply = Math.min(remaining, Number(s.outstandingAmount || 0));
          const newPaid = Number(s.paidAmount || 0) + apply;
          const newOutstanding = Math.max(
            0,
            Number(s.totalAmount || 0) - newPaid,
          );
          const status =
            newOutstanding === 0 ? "PAID" : newPaid > 0 ? "PARTIAL" : "CREDIT";
          await tx.sale.update({
            where: { id: s.id },
            data: {
              paidAmount: newPaid,
              outstandingAmount: newOutstanding,
              paymentStatus: status,
            },
          });
          remaining -= apply;
        }
      }

      return { ok: true, payment };
    });

    return NextResponse.json(result);
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to record payment" },
      { status: 500 },
    );
  }
}
