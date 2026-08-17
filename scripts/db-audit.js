const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("DB Audit - verifying sales/payments/inventory consistency");
  const business = await prisma.business.findFirst();
  if (!business) {
    console.log("No business found. Run migrations and seed.");
    return;
  }

  // Counts
  const totalSales = await prisma.sale.count({
    where: { businessId: business.id },
  });
  const totalPayments = await prisma.payment.count({
    where: { businessId: business.id },
  });
  console.log(`Total sales: ${totalSales}, Total payments: ${totalPayments}`);

  // Sample sales checks
  const sales = await prisma.sale.findMany({
    where: { businessId: business.id },
    take: 50,
  });
  let saleErrors = 0;
  for (const s of sales) {
    const payments = await prisma.payment.findMany({ where: { saleId: s.id } });
    const paySum = payments.reduce((a, b) => a + Number(b.amount || 0), 0);
    const paidAmount = Number(s.paidAmount || 0);
    const outstanding = Number(s.outstandingAmount || 0);
    const total = Number(s.totalAmount || 0);

    if (Math.abs(paySum - paidAmount) > 0.01) {
      console.error(
        `Sale ${s.id} mismatch: paidAmount ${paidAmount} vs payments sum ${paySum}`,
      );
      saleErrors++;
    }
    if (Math.abs(total - (paidAmount + outstanding)) > 0.01) {
      console.error(
        `Sale ${s.id} mismatch total vs paid+outstanding: total ${total}, paid+out ${paidAmount + outstanding}`,
      );
      saleErrors++;
    }

    // verify inventory movements for this sale
    const itemQty =
      (
        await prisma.saleItem.aggregate({
          _sum: { quantity: true },
          where: { saleId: s.id },
        })
      )._sum.quantity || 0;
    const movementQty =
      (
        await prisma.inventoryMovement.aggregate({
          _sum: { quantity: true },
          where: { referenceId: s.id, type: "SALE" },
        })
      )._sum.quantity || 0;
    if (itemQty !== movementQty) {
      console.error(
        `Sale ${s.id} inventory mismatch: items qty ${itemQty} != movements qty ${movementQty}`,
      );
      saleErrors++;
    }
  }

  if (saleErrors === 0)
    console.log("Sales consistency checks passed for sampled sales");

  // Stock checks: for each product, ensure currentStock >= 0
  const products = await prisma.product.findMany({
    where: { businessId: business.id },
  });
  let stockErrors = 0;
  for (const p of products) {
    if (p.currentStock < 0) {
      console.error(
        `Product ${p.id} (${p.name}) has negative stock: ${p.currentStock}`,
      );
      stockErrors++;
    }
  }
  if (stockErrors === 0) console.log("Product stock checks passed");

  // Low stock list
  const low = products.filter((p) => p.currentStock <= p.minimumStock);
  console.log(`Low stock products: ${low.length}`);
  low.forEach((p) =>
    console.log(
      ` - ${p.name}: current ${p.currentStock}, min ${p.minimumStock}`,
    ),
  );

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
