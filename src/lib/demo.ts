import { prisma } from "./prisma";

export async function seedDemoData() {
  // Create or replace a demo-only business and related demo records.
  const demoName = "Demo Mode — Dessie Wholesale";

  return prisma.$transaction(async (tx) => {
    // Remove previous demo business if exists (and its related records)
    const existing = await tx.business.findFirst({ where: { name: demoName } });
    if (existing) {
      const businessId = existing.id;
      await tx.payment.deleteMany({ where: { businessId } });
      await tx.saleItem.deleteMany({ where: { sale: { businessId } } });
      await tx.sale.deleteMany({ where: { businessId } });
      await tx.inventoryMovement.deleteMany({ where: { businessId } });
      await tx.product.deleteMany({ where: { businessId } });
      await tx.customer.deleteMany({ where: { businessId } });
      await tx.user.deleteMany({ where: { businessId } });
      await tx.business.delete({ where: { id: businessId } });
    }

    const business = await tx.business.create({ data: { name: demoName } });

    const user = await tx.user.create({
      data: {
        businessId: business.id,
        name: "Demo Owner",
        email: "demo@dessie.local",
        role: "owner",
      },
    });

    // Products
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
        name: "Soap",
        sku: "SOAP-1",
        category: "Household",
        unit: "bar",
        sellingPrice: 26.0,
        purchasePrice: 18.0,
        currentStock: 500,
        minimumStock: 20,
      },
    ];

    const createdProducts = [];
    for (const p of productsData) {
      const prod = await tx.product.create({
        data: {
          businessId: business.id,
          name: p.name,
          sku: p.sku,
          category: p.category,
          unit: p.unit,
          sellingPrice: p.sellingPrice,
          purchasePrice: p.purchasePrice,
          currentStock: p.currentStock,
          minimumStock: p.minimumStock,
        },
      });
      createdProducts.push(prod);
      await tx.inventoryMovement.create({
        data: {
          businessId: business.id,
          productId: prod.id,
          type: "STOCK_IN",
          quantity: p.currentStock,
          note: "Initial demo stock",
        },
      });
    }

    // Customers
    const customersData = [
      "Ahmed Shop",
      "Selam Mini Market",
      "Habesha Trading",
    ];
    const createdCustomers = [];
    for (const name of customersData) {
      const c = await tx.customer.create({
        data: {
          businessId: business.id,
          name,
          phone: "+251911000000",
          creditLimit: 50000,
        },
      });
      createdCustomers.push(c);
    }

    // Sample sales and payments
    // sale 1 - paid
    const sale1 = await tx.sale.create({
      data: {
        businessId: business.id,
        customerId: createdCustomers[0].id,
        userId: user.id,
        totalAmount: 2600,
        paidAmount: 2600,
        outstandingAmount: 0,
        paymentStatus: "PAID",
        items: {
          create: [
            {
              productId: createdProducts[0].id,
              quantity: 10,
              unitPrice: 260,
              subtotal: 2600,
            },
          ],
        },
      },
    });
    await tx.payment.create({
      data: {
        businessId: business.id,
        customerId: createdCustomers[0].id,
        saleId: sale1.id,
        amount: 2600,
        method: "CASH",
      },
    });
    await tx.inventoryMovement.create({
      data: {
        businessId: business.id,
        productId: createdProducts[0].id,
        type: "SALE",
        quantity: 10,
        referenceId: sale1.id,
      },
    });

    // sale 2 - partial
    const sale2 = await tx.sale.create({
      data: {
        businessId: business.id,
        customerId: createdCustomers[1].id,
        userId: user.id,
        totalAmount: 6000,
        paidAmount: 2000,
        outstandingAmount: 4000,
        paymentStatus: "PARTIAL",
        items: {
          create: [
            {
              productId: createdProducts[2].id,
              quantity: 30,
              unitPrice: 80,
              subtotal: 2400,
            },
            {
              productId: createdProducts[3].id,
              quantity: 75,
              unitPrice: 48,
              subtotal: 3600,
            },
          ],
        },
      },
    });
    await tx.payment.create({
      data: {
        businessId: business.id,
        customerId: createdCustomers[1].id,
        saleId: sale2.id,
        amount: 2000,
        method: "BANK_TRANSFER",
      },
    });
    await tx.inventoryMovement.createMany({
      data: [
        {
          businessId: business.id,
          productId: createdProducts[2].id,
          type: "SALE",
          quantity: 30,
          referenceId: sale2.id,
        },
        {
          businessId: business.id,
          productId: createdProducts[3].id,
          type: "SALE",
          quantity: 75,
          referenceId: sale2.id,
        },
      ],
    });

    // sale 3 - credit
    const sale3 = await tx.sale.create({
      data: {
        businessId: business.id,
        customerId: createdCustomers[2].id,
        userId: user.id,
        totalAmount: 2300,
        paidAmount: 0,
        outstandingAmount: 2300,
        paymentStatus: "CREDIT",
        items: {
          create: [
            {
              productId: createdProducts[4].id,
              quantity: 88,
              unitPrice: 26,
              subtotal: 2288,
            },
          ],
        },
      },
    });
    await tx.inventoryMovement.create({
      data: {
        businessId: business.id,
        productId: createdProducts[4].id,
        type: "SALE",
        quantity: 88,
        referenceId: sale3.id,
      },
    });

    return { businessId: business.id };
  });
}

export async function clearDemoData() {
  const demoName = "Demo Mode — Dessie Wholesale";
  return prisma.$transaction(async (tx) => {
    const existing = await tx.business.findFirst({ where: { name: demoName } });
    if (!existing) return { removed: false };
    const businessId = existing.id;
    await tx.payment.deleteMany({ where: { businessId } });
    await tx.saleItem.deleteMany({ where: { sale: { businessId } } });
    await tx.sale.deleteMany({ where: { businessId } });
    await tx.inventoryMovement.deleteMany({ where: { businessId } });
    await tx.product.deleteMany({ where: { businessId } });
    await tx.customer.deleteMany({ where: { businessId } });
    await tx.user.deleteMany({ where: { businessId } });
    await tx.business.delete({ where: { id: businessId } });
    return { removed: true };
  });
}
