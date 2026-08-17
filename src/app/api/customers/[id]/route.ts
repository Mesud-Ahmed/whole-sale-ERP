import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: { id: string } },
) {
  const id = Number(params.id);
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const sales = await prisma.sale.findMany({
    where: { customerId: id },
    orderBy: { createdAt: "asc" },
  });
  const payments = await prisma.payment.findMany({
    where: { customerId: id },
    orderBy: { createdAt: "asc" },
  });

  // compute aggregates
  const totalPurchases = sales.reduce(
    (s, r) => s + Number(r.totalAmount || 0),
    0,
  );
  const totalPaid = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const outstanding = sales.reduce(
    (s, r) => s + Number(r.outstandingAmount || 0),
    0,
  );

  // Build chronological ledger: combine sales (debit) and payments (credit)
  const entries: Array<any> = [];
  for (const s of sales) {
    entries.push({
      date: s.createdAt,
      type: "Sale",
      description: `Sale #${s.id}`,
      debit: Number(s.totalAmount || 0),
      credit: 0,
      saleId: s.id,
    });
  }
  for (const p of payments) {
    entries.push({
      date: p.createdAt,
      type: "Payment",
      description: p.saleId ? `Payment for Sale #${p.saleId}` : "Payment",
      debit: 0,
      credit: Number(p.amount || 0),
      paymentId: p.id,
    });
  }

  entries.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  // running balance: debit increases balance, credit decreases
  let running = 0;
  const ledger = entries.map((e) => {
    running = running + (Number(e.debit || 0) - Number(e.credit || 0));
    return {
      date: e.date,
      description: e.description,
      debit: e.debit || 0,
      credit: e.credit || 0,
      balance: running,
    };
  });

  return NextResponse.json({
    customer,
    sales,
    payments,
    totals: { totalPurchases, totalPaid, outstanding },
    ledger,
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const id = Number(params.id);
  const body = await request.json();
  const data: any = {};
  for (const key of ["name", "phone", "address", "creditLimit"])
    if (key in body) data[key] = body[key];
  const updated = await prisma.customer.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } },
) {
  const id = Number(params.id);
  await prisma.customer.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
