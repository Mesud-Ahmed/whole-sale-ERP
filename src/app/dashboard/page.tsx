export const dynamic = 'force-dynamic'

import { prisma } from '../../lib/prisma'
import DashboardCard from '../../components/DashboardCard'
import SimpleTable from '../../components/SimpleTable'

function fmtCurrency(value: number | string | { toString: () => string } | null | undefined) {
  if (value == null) return 'ETB 0.00'

  const normalized = typeof value === 'object' && value !== null ? value.toString() : value
  const n = Number(normalized)

  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency: 'ETB',
  }).format(Number.isFinite(n) ? n : 0)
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

  const [
    todaySalesAgg,
    todayPaymentsCount,
    todayPaidCount,
    todayCreditCount,
    todayPartialCount,
    outstandingAgg,
    customersWithDebt,
    allProducts,
    recentSales,
    debtGroups,
  ] = await Promise.all([
    prisma.sale.aggregate({
      _sum: { totalAmount: true },
      where: { businessId: business.id, createdAt: { gte: start, lt: end } },
    }),
    prisma.payment.count({
      where: { businessId: business.id, createdAt: { gte: start, lt: end } },
    }),
    prisma.sale.count({
      where: { businessId: business.id, createdAt: { gte: start, lt: end }, paymentStatus: 'PAID' },
    }),
    prisma.sale.count({
      where: { businessId: business.id, createdAt: { gte: start, lt: end }, paymentStatus: 'CREDIT' },
    }),
    prisma.sale.count({
      where: { businessId: business.id, createdAt: { gte: start, lt: end }, paymentStatus: 'PARTIAL' },
    }),
    prisma.sale.aggregate({
      _sum: { outstandingAmount: true },
      where: { businessId: business.id, outstandingAmount: { gt: 0 } },
    }),
    prisma.sale.groupBy({
      by: ['customerId'],
      where: {
        businessId: business.id,
        outstandingAmount: { gt: 0 },
        customerId: { not: null },
      },
    }),
    prisma.product.findMany({
      where: { businessId: business.id },
      orderBy: { currentStock: 'asc' },
      take: 200,
    }),
    prisma.sale.findMany({
      where: { businessId: business.id },
      include: { customer: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    prisma.sale.groupBy({
      by: ['customerId'],
      where: {
        businessId: business.id,
        outstandingAmount: { gt: 0 },
        customerId: { not: null },
      },
      _sum: { outstandingAmount: true },
    }),
  ])

  const totalOutstanding = Number(outstandingAgg._sum.outstandingAmount ?? 0)
  const lowStockProducts = allProducts.filter((product) => product.currentStock <= product.minimumStock)

  const debts = await Promise.all(
    debtGroups.map(async (group) => {
      const customerId = group.customerId
      const customer = customerId == null ? null : await prisma.customer.findUnique({ where: { id: customerId } })
      const lastPayment = customerId == null ? null : await prisma.payment.findFirst({
        where: { customerId },
        orderBy: { createdAt: 'desc' },
      })

      return {
        customer: customer?.name ?? 'Unknown',
        phone: customer?.phone ?? '',
        totalOwed: fmtCurrency(group._sum.outstandingAmount ?? 0),
        lastPayment: lastPayment ? new Date(lastPayment.createdAt).toLocaleDateString() : '—',
      }
    })
  )

  const recentRows = recentSales.map((sale) => ({
    customer: sale.customer ? sale.customer.name : 'Walk-in',
    date: new Date(sale.createdAt).toLocaleString(),
    total: fmtCurrency(String(sale.totalAmount)),
    paid: fmtCurrency(String(sale.paidAmount)),
    outstanding: fmtCurrency(String(sale.outstandingAmount)),
    status: sale.paymentStatus,
  }))

  const lowStockRows = lowStockProducts.map((product) => ({
    product: product.name,
    currentStock: String(product.currentStock),
    minimumStock: String(product.minimumStock),
  }))

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="mt-4 flex flex-col gap-4 lg:flex-row">
        <div className="flex flex-wrap gap-4 w-full">
          <DashboardCard
            title="Today's Sales"
            value={fmtCurrency(String(todaySalesAgg._sum.totalAmount ?? 0))}
            subtitle="Total sales for today"
          />
          <DashboardCard
            title="Today's Transactions"
            value={String(todayPaymentsCount)}
            subtitle="Payments today"
          />
          <DashboardCard
            title="Today's Paid Sales"
            value={String(todayPaidCount)}
            subtitle="Fully paid sales today"
          />
          <DashboardCard
            title="Today's Credit Sales"
            value={String(todayCreditCount)}
            subtitle="Credit sales today"
          />
          <DashboardCard
            title="Today's Partial Sales"
            value={String(todayPartialCount)}
            subtitle="Partially paid sales today"
          />
          <DashboardCard
            title="Total Outstanding Credit"
            value={fmtCurrency(String(totalOutstanding))}
            subtitle="Sum of outstanding amounts"
          />
          <DashboardCard
            title="Customers With Debt"
            value={String(customersWithDebt.length)}
            subtitle="Customers currently owing money"
          />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold mb-3">Recent Sales</h2>
          <SimpleTable
            columns={[
              { key: 'customer', label: 'Customer' },
              { key: 'date', label: 'Date' },
              { key: 'total', label: 'Total' },
              { key: 'paid', label: 'Paid' },
              { key: 'outstanding', label: 'Outstanding' },
              { key: 'status', label: 'Status' },
            ]}
            rows={recentRows}
          />
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-3">Outstanding Customer Debt</h2>
          <SimpleTable
            columns={[
              { key: 'customer', label: 'Customer' },
              { key: 'phone', label: 'Phone' },
              { key: 'totalOwed', label: 'Total Owed' },
              { key: 'lastPayment', label: 'Last Payment' },
            ]}
            rows={debts}
          />

          <h2 className="text-lg font-semibold mt-6 mb-3">Low Stock</h2>
          <SimpleTable
            columns={[
              { key: 'product', label: 'Product' },
              { key: 'currentStock', label: 'Current' },
              { key: 'minimumStock', label: 'Minimum' },
            ]}
            rows={lowStockRows}
          />
        </div>
      </div>
    </div>
  )
}

