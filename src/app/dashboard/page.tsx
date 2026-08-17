import React from 'react'
import { prisma } from '../../lib/prisma'
import DashboardCard from '../../components/DashboardCard'
import SimpleTable from '../../components/SimpleTable'

function fmtCurrency(value: any) {
  if (value == null) return 'ETB 0.00'
  const n = typeof value === 'string' ? Number(value) : Number(value)
  return new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB' }).format(n)
}

export default async function DashboardPage() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const end = new Date(start)
  end.setDate(start.getDate() + 1)

  const business = await prisma.business.findFirst()
  if (!business) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="mt-4 text-red-600">No business found. Run migrations and seed data.</p>
      </div>
    )
  }

  // Metrics
  const [todaySalesAgg, todayPaymentsCount, outstandingAgg] = await Promise.all([
    prisma.sale.aggregate({
      _sum: { totalAmount: true },
      where: { businessId: business.id, createdAt: { gte: start, lt: end } }
    }),
    prisma.payment.count({ where: { businessId: business.id, createdAt: { gte: start, lt: end } } }),
    prisma.sale.aggregate({
      _sum: { outstandingAmount: true },
      where: { businessId: business.id, outstandingAmount: { gt: 0 } }
    })
  ])

  const totalOutstanding = outstandingAgg._sum.outstandingAmount ?? 0

  // Number of customers with debt
  const customersWithDebt = await prisma.sale.groupBy({
    by: ['customerId'],
    where: { businessId: business.id, outstandingAmount: { gt: 0 }, customerId: { not: null } }
  })

  // Low stock products
  // fetch products for this business and compute low stock in JS
  const allProducts = await prisma.product.findMany({ where: { businessId: business.id }, orderBy: { currentStock: 'asc' }, take: 200 })

  // Recent sales
  const recentSales = await prisma.sale.findMany({
    where: { businessId: business.id },
    include: { customer: true },
    orderBy: { createdAt: 'desc' },
    take: 10
  })

  // Outstanding customer debts summary
  const debtGroups = await prisma.sale.groupBy({
    by: ['customerId'],
    where: { businessId: business.id, outstandingAmount: { gt: 0 }, customerId: { not: null } },
    _sum: { outstandingAmount: true },
    _max: { createdAt: true }
  })

  const debts = []
  for (const g of debtGroups) {
    const customer = await prisma.customer.findUnique({ where: { id: g.customerId! } })
    const lastPayment = await prisma.payment.findFirst({ where: { customerId: g.customerId! }, orderBy: { createdAt: 'desc' } })
    debts.push({
      customer: customer?.name ?? 'Unknown',
      phone: customer?.phone ?? '',
      import React from 'react'
      import { prisma } from '../../lib/prisma'
      import DashboardCard from '../../components/DashboardCard'
      import SimpleTable from '../../components/SimpleTable'

      function fmtCurrency(value: any) {
        if (value == null) return 'ETB 0.00'
        const n = typeof value === 'string' ? Number(value) : Number(value)
        return new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB' }).format(n)
      }

      export default async function DashboardPage() {
        const business = await prisma.business.findFirst()
        if (!business) return (
          <div className="p-6">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="mt-4 text-red-600">No business found. Run migrations and seed.</p>
          </div>
        )

        const now = new Date()
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        const end = new Date(start)
        end.setDate(start.getDate() + 1)

        // Today's sales sum
        const todaySalesAgg = await prisma.sale.aggregate({
          _sum: { totalAmount: true },
          where: { businessId: business.id, createdAt: { gte: start, lt: end } }
        })

        // Today's transactions (payments count)
        const todayPaymentsCount = await prisma.payment.count({ where: { businessId: business.id, createdAt: { gte: start, lt: end } } })

        // Today's paid sales and credit sales counts
        const [todayPaidCount, todayCreditCount, todayPartialCount] = await Promise.all([
          prisma.sale.count({ where: { businessId: business.id, createdAt: { gte: start, lt: end }, paymentStatus: 'PAID' } }),
          prisma.sale.count({ where: { businessId: business.id, createdAt: { gte: start, lt: end }, paymentStatus: 'CREDIT' } }),
          prisma.sale.count({ where: { businessId: business.id, createdAt: { gte: start, lt: end }, paymentStatus: 'PARTIAL' } }),
        ])

        // Total outstanding customer debt
        const outstandingAgg = await prisma.sale.aggregate({ _sum: { outstandingAmount: true }, where: { businessId: business.id, outstandingAmount: { gt: 0 } } })
        const totalOutstanding = Number(outstandingAgg._sum.outstandingAmount ?? 0)

        // Number of customers with outstanding debt
        const customersWithDebt = await prisma.sale.groupBy({ by: ['customerId'], where: { businessId: business.id, outstandingAmount: { gt: 0 }, customerId: { not: null } } })

        // Low stock products
        const lowProducts = await prisma.product.findMany({ where: { businessId: business.id, currentStock: { lte: prisma.raw ? undefined : undefined } }, orderBy: { currentStock: 'asc' }, take: 50 })
        // Prisma can't compare column to column directly in where; compute in JS
        const lowStockProducts = lowProducts.filter(p => p.currentStock <= p.minimumStock)

        // Recent sales
        const recentSales = await prisma.sale.findMany({ where: { businessId: business.id }, include: { customer: true }, orderBy: { createdAt: 'desc' }, take: 10 })

        // Outstanding customer debts summary
        const debtGroups = await prisma.sale.groupBy({ by: ['customerId'], where: { businessId: business.id, outstandingAmount: { gt: 0 }, customerId: { not: null } }, _sum: { outstandingAmount: true } })

        const debts = []
        for (const g of debtGroups) {
          const customer = await prisma.customer.findUnique({ where: { id: g.customerId! } })
          const lastPayment = await prisma.payment.findFirst({ where: { customerId: g.customerId! }, orderBy: { createdAt: 'desc' } })
          debts.push({ customer: customer?.name ?? 'Unknown', phone: customer?.phone ?? '', totalOwed: fmtCurrency(g._sum.outstandingAmount ?? 0), lastPayment: lastPayment ? new Date(lastPayment.createdAt).toLocaleDateString() : '—' })
        }

        const recentRows = recentSales.map(s => ({ customer: s.customer ? s.customer.name : 'Walk-in', date: new Date(s.createdAt).toLocaleString(), total: fmtCurrency(String(s.totalAmount)), paid: fmtCurrency(String(s.paidAmount)), outstanding: fmtCurrency(String(s.outstandingAmount)), status: s.paymentStatus }))
        const lowStockRows = lowStockProducts.map(p => ({ product: p.name, currentStock: String(p.currentStock), minimumStock: String(p.minimumStock) }))

        return (
          <div className="p-6">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <div className="mt-4 flex flex-col gap-4 lg:flex-row">
              <div className="flex gap-4 flex-wrap w-full">
                <DashboardCard title="Today's Sales" value={fmtCurrency(String(todaySalesAgg._sum.totalAmount ?? 0))} subtitle="Total sales for today" />
                <DashboardCard title="Today's Transactions" value={String(todayPaymentsCount)} subtitle="Payments today" />
                <DashboardCard title="Today's Paid Sales" value={String(todayPaidCount)} subtitle="Fully paid sales today" />
                <DashboardCard title="Today's Credit Sales" value={String(todayCreditCount)} subtitle="Credit sales today" />
                <DashboardCard title="Total Outstanding Credit" value={fmtCurrency(String(totalOutstanding))} subtitle="Sum of outstanding amounts" />
                <DashboardCard title="Customers With Debt" value={String(customersWithDebt.length)} subtitle="Customers currently owing money" />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <h2 className="text-lg font-semibold mb-3">Recent Sales</h2>
                <SimpleTable columns={[{ key: 'customer', label: 'Customer' }, { key: 'date', label: 'Date' }, { key: 'total', label: 'Total' }, { key: 'paid', label: 'Paid' }, { key: 'outstanding', label: 'Outstanding' }, { key: 'status', label: 'Status' }]} rows={recentRows} />
              </div>

              <div>
                <h2 className="text-lg font-semibold mb-3">Outstanding Customer Debt</h2>
                <SimpleTable columns={[{ key: 'customer', label: 'Customer' }, { key: 'phone', label: 'Phone' }, { key: 'totalOwed', label: 'Total Owed' }, { key: 'lastPayment', label: 'Last Payment' }]} rows={debts} />

                <h2 className="text-lg font-semibold mt-6 mb-3">Low Stock</h2>
                <SimpleTable columns={[{ key: 'product', label: 'Product' }, { key: 'currentStock', label: 'Current' }, { key: 'minimumStock', label: 'Minimum' }]} rows={lowStockRows} />
              </div>
            </div>
          </div>
        )
      }
