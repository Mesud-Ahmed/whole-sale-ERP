const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function toDecimal(n) {
  return n === null || n === undefined
    ? null
    : n.toFixed
      ? n.toFixed(2)
      : String(n);
}

async function main() {
  console.log("Seeding Dessie Wholesale Demo...");

  // clean existing data (keep order for FKs)
  await prisma.payment.deleteMany();
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.inventoryMovement.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();
  await prisma.business.deleteMany();

  // Create business
  const business = await prisma.business.create({
    data: {
      name: "Dessie Wholesale Demo",
    },
  });

  // Create user
  const user = await prisma.user.create({
    data: {
      businessId: business.id,
      name: "Owner",
      email: "owner@dessie-demo.local",
      role: "owner",
    },
  });

  // Products (ETB prices and realistic stocks)
  const productsData = [
    {
      name: "Cooking Oil",
      sku: "OIL-1",
      category: "Edible",
      unit: "L",
      sellingPrice: 260.0,
      purchasePrice: 220.0,
      currentStock: 120,
      minimumStock: 10,
    },
    {
      name: "Sugar",
      sku: "SUGAR-1",
      category: "Grocery",
      unit: "kg",
      sellingPrice: 65.0,
      purchasePrice: 52.0,
      currentStock: 1000,
      minimumStock: 50,
    },
    {
      name: "Rice",
      sku: "RICE-1",
      category: "Grocery",
      unit: "kg",
      sellingPrice: 80.0,
      purchasePrice: 68.0,
      currentStock: 800,
      minimumStock: 50,
    },
    {
      name: "Flour",
      sku: "FLOUR-1",
      category: "Grocery",
      unit: "kg",
      sellingPrice: 46.0,
      purchasePrice: 35.0,
      currentStock: 600,
      minimumStock: 30,
    },
    {
      name: "Pasta",
      sku: "PASTA-1",
      category: "Grocery",
      unit: "pack",
      sellingPrice: 42.0,
      purchasePrice: 32.0,
      currentStock: 300,
      minimumStock: 20,
    },
    {
      name: "Soap",
      sku: "SOAP-1",
      category: "Household",
      unit: "bar",
      sellingPrice: 26.0,
      purchasePrice: 18.0,
      currentStock: 500,
      minimumStock: 20,
    },
    {
      name: "Bottled Water",
      sku: "WATER-1",
      category: "Beverage",
      unit: "1.5L",
      sellingPrice: 22.0,
      purchasePrice: 12.0,
      currentStock: 400,
      minimumStock: 30,
    },
    {
      name: "Soft Drinks",
      sku: "SODA-1",
      category: "Beverage",
      unit: "bottle",
      sellingPrice: 36.0,
      purchasePrice: 26.0,
      currentStock: 350,
      minimumStock: 30,
    },
  ];

  const products = [];
  for (const p of productsData) {
    const created = await prisma.product.create({
      data: {
        businessId: business.id,
        name: p.name,
        sku: p.sku,
        category: p.category,
        unit: p.unit,
        sellingPrice: toDecimal(p.sellingPrice),
        purchasePrice: toDecimal(p.purchasePrice),
        currentStock: p.currentStock,
        minimumStock: p.minimumStock,
      },
    });
    products.push(created);

    // initial stock-in movement
    await prisma.inventoryMovement.create({
      data: {
        businessId: business.id,
        productId: created.id,
        type: "STOCK_IN",
        quantity: p.currentStock,
        note: "Initial stock import",
      },
    });
  }

  // Customers
  const customersData = [
    { name: "Ahmed Shop", phone: "+251911000001" },
    { name: "Selam Mini Market", phone: "+251911000002" },
    { name: "Habesha Trading", phone: "+251911000003" },
    { name: "Buna Shop", phone: "+251911000004" },
    { name: "Abebe Store", phone: "+251911000005" },
  ];

  const customers = [];
  for (const c of customersData) {
    const created = await prisma.customer.create({
      data: {
        businessId: business.id,
        name: c.name,
        phone: c.phone,
        creditLimit: toDecimal(50000),
      },
    });
    customers.push(created);
  }

  // Helper to create sales
  async function createSale({
    customer,
    items,
    paidAmount = 0,
    method = "CASH",
    daysAgo = 0,
  }) {
    const when = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

    // compute totals
    let total = 0;
    const itemsData = [];
    for (const it of items) {
      const prod = products.find((p) => p.sku === it.sku);
      if (!prod) throw new Error("Product not found: " + it.sku);
      const subtotal = it.qty * it.unitPrice;
      total += subtotal;
      itemsData.push({
        productId: prod.id,
        quantity: it.qty,
        unitPrice: toDecimal(it.unitPrice),
        subtotal: toDecimal(subtotal),
      });
    }

    const outstanding = Math.max(0, total - paidAmount);
    const paymentStatus =
      paidAmount >= total ? "PAID" : paidAmount > 0 ? "PARTIAL" : "CREDIT";

    const sale = await prisma.sale.create({
      data: {
        businessId: business.id,
        customerId: customer ? customer.id : null,
        userId: user.id,
        totalAmount: toDecimal(total),
        paidAmount: toDecimal(paidAmount),
        outstandingAmount: toDecimal(outstanding),
        paymentStatus,
        createdAt: when,
        items: {
          create: itemsData.map((d) => ({
            productId: d.productId,
            quantity: d.quantity,
            unitPrice: d.unitPrice,
            subtotal: d.subtotal,
          })),
        },
      },
    });

    // record payment if any
    if (paidAmount > 0) {
      await prisma.payment.create({
        data: {
          businessId: business.id,
          customerId: customer ? customer.id : null,
          saleId: sale.id,
          amount: toDecimal(paidAmount),
          method: method,
          createdAt: when,
        },
      });
    }

    // update product stocks and create inventory movements
    for (const it of itemsData) {
      await prisma.product.update({
        where: { id: it.productId },
        data: { currentStock: { decrement: it.quantity } },
      });
      await prisma.inventoryMovement.create({
        data: {
          businessId: business.id,
          productId: it.productId,
          type: "SALE",
          quantity: it.quantity,
          referenceId: sale.id,
          note: `Sold in sale #${sale.id}`,
          createdAt: when,
        },
      });
    }

    return sale;
  }

  // Create sample historical sales
  // Fully paid sale
  await createSale({
    customer: customers[0],
    items: [
      { sku: "OIL-1", qty: 10, unitPrice: 260.0 },
      { sku: "SUGAR-1", qty: 20, unitPrice: 65.0 },
    ],
    paidAmount: 10 * 260 + 20 * 65,
    method: "CASH",
    daysAgo: 7,
  });

  // Partially paid sale
  await createSale({
    customer: customers[1],
    items: [
      { sku: "RICE-1", qty: 30, unitPrice: 80.0 },
      { sku: "PASTA-1", qty: 20, unitPrice: 42.0 },
    ],
    paidAmount: 1000.0,
    method: "BANK_TRANSFER",
    daysAgo: 4,
  });

  // Credit sale (no payment)
  await createSale({
    customer: customers[2],
    items: [{ sku: "FLOUR-1", qty: 50, unitPrice: 46.0 }],
    paidAmount: 0,
    method: "OTHER",
    daysAgo: 3,
  });

  // Mixed sale partially paid via TELEBIRR
  await createSale({
    customer: customers[3],
    items: [
      { sku: "SOAP-1", qty: 40, unitPrice: 26.0 },
      { sku: "WATER-1", qty: 60, unitPrice: 22.0 },
    ],
    paidAmount: 2000.0,
    method: "TELEBIRR",
    daysAgo: 2,
  });

  // Small cash sale fully paid
  await createSale({
    customer: customers[4],
    items: [{ sku: "SODA-1", qty: 12, unitPrice: 36.0 }],
    paidAmount: 12 * 36,
    method: "CASH",
    daysAgo: 1,
  });

  console.log("Seeding finished.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
