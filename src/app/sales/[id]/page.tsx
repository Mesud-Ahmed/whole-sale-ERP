"use client";
import React, { useEffect, useState } from "react";

export default function SaleDetail({ params }: { params: { id: string } }) {
  const id = params.id;
  const [sale, setSale] = useState<any>(null);

  useEffect(() => {
    fetchSale();
  }, [id]);

  async function fetchSale() {
    const res = await fetch(`/api/sales/${id}`);
    const json = await res.json();
    setSale(json);
  }

  if (!sale) return <div className="p-6">Loading...</div>;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Sale #{sale.id}</h1>
          <div className="text-sm text-gray-600">
            {new Date(sale.createdAt).toLocaleString()}
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500">Total</div>
          <div className="font-semibold">
            ETB {Number(sale.totalAmount).toFixed(2)}
          </div>
          <div className="text-sm text-gray-500">Paid</div>
          <div className="font-semibold">
            ETB {Number(sale.paidAmount).toFixed(2)}
          </div>
        </div>
      </div>

      <div className="mt-6 bg-white rounded shadow p-4">
        <h2 className="font-semibold mb-2">Products</h2>
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-2 text-left">Product</th>
              <th className="px-3 py-2 text-right">Unit Price</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {sale.items.map((it: any) => (
              <tr key={it.id} className="border-t">
                <td className="px-3 py-2">
                  {it.product ? it.product.name : "Product " + it.productId}
                </td>
                <td className="px-3 py-2 text-right">
                  ETB {Number(it.unitPrice).toFixed(2)}
                </td>
                <td className="px-3 py-2 text-right">{it.quantity}</td>
                <td className="px-3 py-2 text-right">
                  ETB {Number(it.subtotal).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded shadow p-4">
          <h3 className="font-semibold">Customer</h3>
          <div>{sale.customer ? sale.customer.name : "Walk-in"}</div>
        </div>
        <div className="bg-white rounded shadow p-4">
          <h3 className="font-semibold">Payments</h3>
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left">Date</th>
                <th className="px-3 py-2 text-right">Amount</th>
                <th className="px-3 py-2">Method</th>
              </tr>
            </thead>
            <tbody>
              {sale.payments.map((p: any) => (
                <tr key={p.id} className="border-t">
                  <td className="px-3 py-2">
                    {new Date(p.createdAt).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right">
                    ETB {Number(p.amount).toFixed(2)}
                  </td>
                  <td className="px-3 py-2">{p.method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
